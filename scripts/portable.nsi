Unicode true
!define APP_NAME "FormMet"
!define APP_VERSION "1.0.0"
!define APP_EXE "FormMet.exe"

Name "${APP_NAME} ${APP_VERSION} Portable"
OutFile "..\release\FormMet-Portable-${APP_VERSION}-x64.exe"
Icon "..\build\icon.ico"
RequestExecutionLevel user
SilentInstall silent
SetCompressor zlib

Section ""
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\app"
  File /r "..\release\win-unpacked\*.*"
  ExecWait '"$PLUGINSDIR\app\${APP_EXE}"'
SectionEnd
