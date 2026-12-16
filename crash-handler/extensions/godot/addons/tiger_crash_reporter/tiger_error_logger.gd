extends Logger

const OWN_PREFIX := "TigerCrashReporter"

var _callback: Callable
var _mutex := Mutex.new()
var _caught := false


func _init(callback: Callable) -> void:
	_callback = callback


func _log_error(function: String, file: String, line: int, code: String, rationale: String,
		_editor_notify: bool, error_type: int, script_backtraces: Array[ScriptBacktrace]) -> void:
	var message := code if rationale.is_empty() else rationale
	var is_script_error := error_type == ERROR_TYPE_SCRIPT
	var is_pushed_error := error_type == ERROR_TYPE_ERROR and function == "push_error"

	if not is_script_error and not is_pushed_error:
		return

	if is_pushed_error and message.begins_with(OWN_PREFIX):
		return

	_mutex.lock()
	var already_caught := _caught
	_caught = true
	_mutex.unlock()

	if already_caught:
		return

	var script := file if is_script_error else "unknown"
	var script_line := line if is_script_error else 0
	var frames := PackedStringArray()
	for backtrace in script_backtraces:
		for i in backtrace.get_frame_count():
			if frames.is_empty() and is_pushed_error:
				script = backtrace.get_frame_file(i)
				script_line = backtrace.get_frame_line(i)
			frames.append("#%d %s (%s:%d)" % [
				frames.size(),
				backtrace.get_frame_function(i),
				backtrace.get_frame_file(i),
				backtrace.get_frame_line(i),
			])
	if frames.is_empty() and is_script_error:
		frames.append("#0 %s (%s:%d)" % [function, file, line])

	_callback.call_deferred(message, script, script_line, frames)
