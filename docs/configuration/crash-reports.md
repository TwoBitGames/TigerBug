# Crash Reports Configuration

TigerBug can automatically parse and categorize crash reports from your game. Set up custom templates to extract the exact information you need from your crash logs.

## Basic setup

1. Go to Admin Dashboard → Project Management
2. Click the three dots on any project → "Crash Reports"
3. Configure your settings:
   - **Enable/Disable**: Turn crash reporting on or off for this project
   - **Minimum Version**: Block crash reports from versions below this (uses semantic versioning)
   - **Custom Template**: Define how to parse your crash log format

## Send reports from your game

Pick your engine below. If you use something else, send a `POST` request to `/api/crash-reports/submit` yourself.

TigerBug accepts one report per hour and four per day from the same IP address.

## GameMaker

The GameMaker extension sends crash reports from GML with an asynchronous HTTP request.

### Install the extension

Add the extension from `crash-handler/extensions/gml` in the repository to your project.

### Report unhandled exceptions

GameMaker closes the game after an unhandled exception, so save the report and send it on the next start. Run this once when your game starts:

```gml
tiger_set_server("https://bugs.example.com");
tiger_set_project_id(1);
tiger_set_version("1.0.0");

if (file_exists("crash.txt")) {
    var buffer = buffer_load("crash.txt");
    tiger_send_report(buffer_read(buffer, buffer_string), "");
    buffer_delete(buffer);
    file_delete("crash.txt");
}

exception_unhandled_handler(function(ex) {
    var buffer = buffer_create(1, buffer_grow, 1);
    buffer_write(buffer, buffer_string, ex.longMessage);
    buffer_save(buffer, "crash.txt");
    buffer_delete(buffer);
    return 0;
});
```

### GML functions

| Function | What it does |
|----------|--------------|
| `tiger_set_server(url)` | Sets the address of your TigerBug server, including `http://` or `https://` |
| `tiger_set_project_id(project_id)` | Sets the project that receives the reports |
| `tiger_set_version(version)` | Sets the version of your game |
| `tiger_send_report(crash_data, [user_story])` | Sends a report, with an optional text about what the player was doing |

`tiger_send_report` returns the HTTP request ID, or `-1` if the server, the project ID or the crash data is missing. Compare the ID with `async_load[? "id"]` in the Async HTTP event to see the server's answer.

## Godot

The Godot addon catches errors in your game and sends them to TigerBug. What it can catch depends on [how you export](#what-is-caught). It needs Godot 4.5 or newer.

### Install the addon

1. Copy `crash-handler/extensions/godot/addons/tiger_crash_reporter` from the repository into the `addons` folder of your project
2. Open **Project → Project Settings → Plugins** and enable **TigerCrashReporter**

Enabling the plugin adds the `TigerCrashReporter` autoload, which you can use from any script.

### Catch errors

Call this once when your game starts, for example in `_ready()` of your main scene:

```gdscript
func _ready() -> void:
	TigerCrashReporter.set_server("https://bugs.example.com")
	TigerCrashReporter.set_project_id(1)
	TigerCrashReporter.catch_errors()
```

The addon sends the first script error or `push_error()` call of each run. The version comes from **Application → Config → Version** in your project settings.

When you start the game from the editor, the debugger may pause it on a script error. Press **Continue** to send the report.

### Ask the player what happened

Pass a function to `catch_errors()` to handle the report yourself:

```gdscript
func _ready() -> void:
	TigerCrashReporter.catch_errors(_on_crash)

func _on_crash(report: String) -> void:
	var story: String = await ask_player_what_happened()
	TigerCrashReporter.send_report(report, story)
```

`ask_player_what_happened()` stands for your own dialog.

### What is caught

| | Editor | Export with debug | Release export |
|---|--------|-------------------|----------------|
| Script errors, such as a call on `null` | Yes | Yes | No |
| `push_error()` | Yes | Yes | Yes |
| Hard crashes, if enabled | No | Yes | Yes |
| `send_report()` | Yes | Yes | Yes |

::: warning
Godot removes most script error checks from release builds. A call on `null` or reading past the end of an array is silently skipped there, so no addon can catch it.
:::

There are two ways to get errors from your players:

- Export with **Export With Debug** enabled. All script errors are caught, but the game runs somewhat slower. This works well for playtests and demos.
- Use a release export and call `push_error()` where your code notices a problem:

```gdscript
if save_data.is_empty():
	push_error("Save file is broken")
```

To get a stack trace for `push_error()` in release exports, enable **Debug → Settings → GDScript → Always Track Call Stacks** in your project settings. You need to turn on **Advanced Settings** to see it.

### Detect hard crashes

A hard crash ends the whole game at once, for example when you divide an integer by zero in a release export. The addon can notice this on the next start. This is off by default:

```gdscript
func _ready() -> void:
	TigerCrashReporter.catch_errors()
	TigerCrashReporter.detect_hard_crashes()
```

The addon reports "The game closed unexpectedly" with the version that crashed. There is no stack trace, because the game was already gone.

These reports can be false alarms. Ending the game in the task manager, a power cut or starting the game twice at the same time looks the same as a crash.

### Autoload reference

| Member | What it does |
|--------|--------------|
| `set_server(url)` | Sets the address of your TigerBug server, including `http://` or `https://` |
| `set_project_id(project_id)` | Sets the project that receives the reports |
| `set_version(version)` | Replaces the version from the project settings |
| `catch_errors(handler)` | Catches the first error and sends it, or passes the report to the optional `handler` |
| `detect_hard_crashes()` | Reports on the next start if the game did not close properly |
| `send_report(crash_data, user_story)` | Sends a report, with an optional text about what the player was doing |
| `report_completed(request_id, success, response)` | Signal, emitted when the server has answered or the request has failed |

`send_report()` returns a request ID, or `-1` if the report could not be sent. Wait for the signal before you quit the game:

```gdscript
if TigerCrashReporter.send_report(report) != -1:
	await TigerCrashReporter.report_completed
get_tree().quit()
```

## How the parsing works

**With a template**: You get exact control over what gets extracted from where. The parser creates a regex pattern from your template and extracts data into specific fields.

**Without a template**: TigerBug runs an automatic detection algorithm that tries to make sense of whatever crash data you throw at it. Here's how it works:

### Automatic parsing algorithm

When no template is provided, the system runs a text-based parsing algorithm to extract useful information from your crash data:

**Step 1: Section-based parsing**
The parser splits the crash data into sections based on colon-separated headers. It scans for patterns like:
```
Error: Something went wrong
Stack Trace: at function() line 42
Version: 1.2.3
```

The algorithm recognizes these common section headers:
- Error sections: "error", "exception", "short error", "crash reason", "fault", "problem", "message", "description"
- Stack sections: "stack trace", "call stack", "backtrace", "stacktrace"
- Version sections: "version", "build", "app version", "application version"
- OS sections: "os", "platform", "operating system", "system"

**Step 2: Line-by-line fallback**
If section parsing doesn't find error information, it falls back to scanning each line individually:

For error messages, it looks for lines containing:
- "error:" or "exception:"
- Takes the first match as the primary error

For stack traces, it identifies stack lines by looking for patterns like:
- Lines starting with whitespace followed by "at "
- Lines containing ".js:", ".exe", or "in " followed by file paths
- Lines that look like function calls with parentheses

Once it finds the start of a stack trace, it continues collecting lines until it hits a section boundary or unrelated content.

For version numbers, it uses regex to find patterns like:
- Semantic versions: "1.2.3", "2.0.1-beta"
- Build numbers: "build 1234"
- Any sequence of numbers separated by dots

### Similarity detection

The system also runs duplicate detection to group similar crashes. It generates a signature from the error message, stack trace, and application version. When new crashes come in, it compares signatures to find matches and increments the frequency counter instead of creating duplicate entries.

For fuzzy matching, it normalizes error messages by removing common noise (timestamps, memory addresses, random IDs) and compares similarity scores. If two crashes are 95% similar, they're considered the same issue.

### Why this matters for your game

This automatic parsing is designed to handle the messy reality of game development. Whether you're shipping a Unity game that outputs .NET stack traces, an Unreal game with C++ crashes, or a custom engine that logs to plain text files, the algorithm adapts to extract whatever useful information it can find.

The trade-off is precision vs. convenience. Automatic parsing might miss some details or misinterpret your log format, but it works out of the box with zero configuration. If you need exact control over what gets extracted, use a custom template.

## Template variables

| Variable | Captures | Example |
|----------|----------|---------|
| `%error%` | Main error message | "NullPointerException in GameManager" |
| `%stack_trace%` | Stack trace or call stack | Function call hierarchy |
| `%script%` | Script or file name | "player_controller.gml" |
| `%line%` | Line number | "142" |
| `%any%` | Wildcard - matches anything | Timestamps, file paths, etc. |

**Note**: Version and OS information are automatically captured from the crash report metadata sent by your game client, so you don't need to include `%version%` or `%os%` variables in your template.

## Template example

Say your game outputs crash logs like this:
```
CRASHLOG
Time: 05.04.2025 | 16:52:05
########################################
Short Error:
NullReferenceException in PlayerController
Error Script:
PlayerController.cs
Error Line:
142
########################################
Full Error:
Object reference not set to an instance of an object
at PlayerController.Update() in PlayerController.cs:line 142
at UnityEngine.MonoBehaviour.Internal_InvokeUpdateMethod()
########################################
File saved at: %AppData%\MyGame\crashlog.txt
```

Your template would be:
```
CRASHLOG
Time: %any%
########################################
Short Error:
%error%
Error Script:
%script%
Error Line:
%line%
########################################
Full Error:
%stack_trace%
########################################
File saved at: %any%
```

This extracts:
- **Error**: "NullReferenceException in PlayerController"
- **Script:Line**: "PlayerController.cs:142" (combined display)
- **Stack Trace**: "Object reference not set to an instance of an object\nat PlayerController.Update() in PlayerController.cs:line 142\nat UnityEngine.MonoBehaviour.Internal_InvokeUpdateMethod()"

The script and line information are automatically combined with a colon separator for display in the UI. If a script name contains colons, they will be escaped with backslashes.

### Godot template

Reports from the Godot addon work without a template. To also show the script and line, use this one:

```
CRASHLOG
Error: %error%
Script: %script%
Line: %line%
Stack Trace:
%stack_trace%
Version: %any%
Engine: %any%
Time: %any%
```

## Template boundaries

The parser stops capturing at the next piece of literal text in your template. If you have:
```
Error:
%error%
########################################
```

It will capture everything after "Error:" until it hits the "########################################" line. This prevents capturing extra content you don't want.

## Strict mode

When you provide a custom template, crash reports that don't match the structure get rejected with a 400 error. This ensures you only get properly formatted reports.

Use `%any%` variables for parts that change (timestamps, file paths) while keeping the structure consistent.

## Version filtering

Set a minimum version to automatically reject crash reports from older builds. Uses semantic versioning comparison:
- "1.0.0" blocks anything below 1.0.0
- "2.1.0" allows 2.1.0 and above
- Pre-release versions like "1.0.0-beta" are normalized to "1.0.0" for comparison

## When conversion happens

Crash reports can be converted to issues. The conversion process:
1. Creates a new issue with crash details
2. Attaches the raw crash data as a file
3. Pre-fills title and description with extracted information
4. Marks the crash report as "Converted"

The generated issue description includes:
- Crash frequency and first occurrence date
- Error message in a code block
- Version and OS information (from request metadata)
- Script and line location (if captured)
- Stack trace in a code block
- Space for additional debugging notes

## Troubleshooting

| Problem | Likely cause | Solution |
|---------|--------------|----------|
| Template not matching | Structure doesn't align | Use `%any%` for variable content |
| Missing data | Variables not capturing | Check boundary text placement |
| Reports rejected | Template too strict | Add more `%any%` variables |
| Version blocking working wrong | Invalid semver format | Use proper format like "1.0.0" |

The parsing algorithm prioritizes your template first, then falls back to automatic detection if template parsing fails.