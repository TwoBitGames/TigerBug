@tool
extends EditorPlugin

const AUTOLOAD_NAME := "TigerCrashReporter"


func _enable_plugin() -> void:
	var directory: String = get_script().resource_path.get_base_dir()
	add_autoload_singleton(AUTOLOAD_NAME, directory.path_join("tiger_crash_reporter.gd"))


func _disable_plugin() -> void:
	remove_autoload_singleton(AUTOLOAD_NAME)
