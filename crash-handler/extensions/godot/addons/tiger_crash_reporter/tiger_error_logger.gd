extends Logger

var _callback: Callable
var _mutex := Mutex.new()
var _caught := false


func _init(callback: Callable) -> void:
	_callback = callback


func _log_error(function: String, file: String, line: int, code: String, rationale: String,
		_editor_notify: bool, error_type: int, script_backtraces: Array[ScriptBacktrace]) -> void:
	if error_type != ERROR_TYPE_SCRIPT:
		return

	_mutex.lock()
	var already_caught := _caught
	_caught = true
	_mutex.unlock()

	if already_caught:
		return

	var frames := PackedStringArray()
	for backtrace in script_backtraces:
		for i in backtrace.get_frame_count():
			frames.append("#%d %s (%s:%d)" % [
				frames.size(),
				backtrace.get_frame_function(i),
				backtrace.get_frame_file(i),
				backtrace.get_frame_line(i),
			])
	if frames.is_empty():
		frames.append("#0 %s (%s:%d)" % [function, file, line])

	var message := code if rationale.is_empty() else rationale
	_callback.call_deferred(message, file, line, frames)
