import AppKit
let workspace = NSWorkspace.shared
let official = "/Applications/ChatGPT.app"
let identifier = "com.openai.codex"
let worker = URL(fileURLWithPath:CommandLine.arguments[0]).deletingLastPathComponent().appendingPathComponent("embed.mjs")
var monitors = [pid_t:Process]()
var lastRetry = Date.distantPast
var pending:pid_t?
func arguments(_ pid:pid_t) -> String {
    let p=Process(), pipe=Pipe()
    p.executableURL=URL(fileURLWithPath:"/bin/ps")
    p.arguments=["-ww","-p",String(pid),"-o","command="]
    p.standardOutput=pipe
    do {try p.run()} catch {return ""}
    let data=pipe.fileHandleForReading.readDataToEndOfFile()
    p.waitUntilExit()
    return String(decoding:data,as:UTF8.self).trimmingCharacters(in:.whitespacesAndNewlines)
}
func attach(_ pid:pid_t) {
    if monitors[pid]?.isRunning == true {return}
    let p=Process()
    p.executableURL=URL(fileURLWithPath:"/opt/homebrew/bin/node")
    p.arguments=["--disable-warning=ExperimentalWarning",worker.path,String(pid)]
    do {try p.run(); monitors[pid]=p} catch {NSLog("Meter worker unavailable")}
}
func handle(_ app:NSRunningApplication, fresh:Bool) {
    guard app.bundleIdentifier==identifier,app.bundleURL?.path==official,!app.isTerminated else {return}
    let pid=app.processIdentifier
    let cmd=arguments(pid)
    if cmd.contains(" --remote-debugging-port=0") {attach(pid);return}
    guard fresh,cmd==official+"/Contents/MacOS/ChatGPT",pending==nil,
        let launch=app.launchDate,Date().timeIntervalSince(launch)<5,
        Date().timeIntervalSince(lastRetry)>15 else {return}
    pending=pid
    lastRetry=Date()
    guard app.terminate() else {pending=nil;return}
    DispatchQueue.main.asyncAfter(deadline:.now()+6) {
        if pending==pid {pending=nil}
    }
}
func ended(_ pid:pid_t) {
    if let child=monitors.removeValue(forKey:pid), child.isRunning {child.terminate()}
    guard pending==pid else {return}
    pending=nil
    let config=NSWorkspace.OpenConfiguration()
    config.arguments=["--remote-debugging-address=127.0.0.1","--remote-debugging-port=0"]
    workspace.openApplication(at:URL(fileURLWithPath:official),configuration:config){ app,error in
        if let app=app {DispatchQueue.main.async{handle(app,fresh:false)}}
    }
}
let center=workspace.notificationCenter
let start=center.addObserver(forName:NSWorkspace.didLaunchApplicationNotification,object:nil,queue:.main){ n in
    if let app=n.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication {handle(app,fresh:true)}
}
let stop=center.addObserver(forName:NSWorkspace.didTerminateApplicationNotification,object:nil,queue:.main){ n in
    if let app=n.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication {ended(app.processIdentifier)}
}
func check(){
    for app in NSRunningApplication.runningApplications(withBundleIdentifier:identifier) {handle(app,fresh:false)}
}
check()
let timer=Timer.scheduledTimer(withTimeInterval:15,repeats:true){_ in check()}
RunLoop.main.run()
