extends Node

signal report_completed(request_id: int, success: bool, response: Dictionary)

const ErrorLogger := preload("tiger_error_logger.gd")
const USER_AGENT := "TigerCrashReporter-Godot/1.0.0"
const TIMEOUT_SECONDS := 30.0
const SESSION_FILE := "user://tiger_crash_reporter_session.json"

var _server_url := ""
var _project_id := 0
var _version := ""
var _next_request_id := 0
var _crash_handler: Callable
var _logger: ErrorLogger
var _detecting_hard_crashes := false
var _hard_crash_report := ""
var _hard_crash_version := ""


func _init() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_version = str(ProjectSettings.get_setting("application/config/version", ""))


func _exit_tree() -> void:
	if _logger:
		OS.remove_logger(_logger)
		_logger = null

	if _detecting_hard_crashes:
		_end_session()


func _notification(what: int) -> void:
	if not _detecting_hard_crashes:
		return

	if what == NOTIFICATION_APPLICATION_PAUSED:
		_end_session()
	elif what == NOTIFICATION_APPLICATION_RESUMED:
		_begin_session()


func set_server(url: String) -> bool:
	if not url.begins_with("http://") and not url.begins_with("https://"):
		push_error("TigerCrashReporter Error: URL must start with http:// or https://")
		return false

	_server_url = url.trim_suffix("/")
	return true


func set_project_id(project_id: int) -> bool:
	if project_id <= 0:
		push_error("TigerCrashReporter Error: Project ID must be greater than 0")
		return false

	_project_id = project_id
	return true


func set_version(version: String) -> bool:
	_version = version
	if _detecting_hard_crashes:
		_begin_session()
	return true


func catch_errors(handler := Callable()) -> void:
	_crash_handler = handler

	if not _logger:
		_logger = ErrorLogger.new(_on_error_caught)
		OS.add_logger(_logger)


func detect_hard_crashes() -> void:
	if _detecting_hard_crashes or OS.has_feature("editor"):
		return

	if FileAccess.file_exists(SESSION_FILE):
		var session: Variant = JSON.parse_string(FileAccess.get_file_as_string(SESSION_FILE))
		if session is Dictionary:
			_hard_crash_version = str(session.get("version", ""))
		_hard_crash_report = _build_report(
			"The game closed unexpectedly", "unknown", 0, PackedStringArray(), _hard_crash_version
		)
		_deliver.call_deferred(_hard_crash_report)

	_detecting_hard_crashes = true
	_begin_session()


func send_report(crash_data: String, user_story := "") -> int:
	if _server_url.is_empty():
		push_error("TigerCrashReporter Error: Server URL not set. Call set_server() first.")
		return -1

	if _project_id <= 0:
		push_error("TigerCrashReporter Error: Project ID not set. Call set_project_id() first.")
		return -1

	if crash_data.is_empty():
		push_error("TigerCrashReporter Error: Crash data cannot be empty.")
		return -1

	var payload := {
		"id": _project_id,
		"report": Marshalls.utf8_to_base64(crash_data),
		"os": OS.get_name(),
	}

	var version := _hard_crash_version if crash_data == _hard_crash_report else _version
	if not version.is_empty():
		payload["version"] = version

	if not user_story.is_empty():
		payload["user_story"] = Marshalls.utf8_to_base64(user_story)

	var request_id := _next_request_id
	var request := HTTPRequest.new()
	request.timeout = TIMEOUT_SECONDS
	add_child(request)
	request.request_completed.connect(_on_request_completed.bind(request_id, request))

	var headers := PackedStringArray([
		"Content-Type: application/json",
		"User-Agent: " + USER_AGENT,
	])
	var error := request.request(
		_server_url + "/api/crash-reports/submit", headers, HTTPClient.METHOD_POST, JSON.stringify(payload)
	)

	if error != OK:
		push_error("TigerCrashReporter Error: Could not start request (%s)." % error_string(error))
		request.queue_free()
		return -1

	_next_request_id += 1
	return request_id


func _on_error_caught(message: String, file: String, line: int, frames: PackedStringArray) -> void:
	_deliver(_build_report(message, file, line, frames, _version))


func _build_report(message: String, file: String, line: int, frames: PackedStringArray, version: String) -> String:
	return "\n".join([
		"CRASHLOG",
		"Error: %s" % " ".join(message.split("\n", false)),
		"Script: %s" % file,
		"Line: %d" % line,
		"Stack Trace:",
		"not available" if frames.is_empty() else "\n".join(frames),
		"Version: %s" % ("unknown" if version.is_empty() else version),
		"Engine: Godot %s" % Engine.get_version_info().string,
		"Time: %s" % Time.get_datetime_string_from_system(true),
	])


func _deliver(report: String) -> void:
	if _crash_handler.is_valid():
		_crash_handler.call(report)
	else:
		send_report(report)


func _begin_session() -> void:
	var file := FileAccess.open(SESSION_FILE, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify({"version": _version}))
		file.close()


func _end_session() -> void:
	if FileAccess.file_exists(SESSION_FILE):
		DirAccess.remove_absolute(SESSION_FILE)


func _on_request_completed(result: int, response_code: int, _headers: PackedStringArray,
		body: PackedByteArray, request_id: int, request: HTTPRequest) -> void:
	request.queue_free()

	var success := result == HTTPRequest.RESULT_SUCCESS and response_code >= 200 and response_code < 300
	var json := JSON.new()
	var response := {}
	if json.parse(body.get_string_from_utf8()) == OK and json.data is Dictionary:
		response = json.data

	if not success:
		push_warning("TigerCrashReporter: Report was not accepted (result %d, HTTP %d). %s" % [
			result, response_code, response.get("error", ""),
		])

	report_completed.emit(request_id, success, response)
