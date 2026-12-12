!include "nsDialogs.nsh"
!include "LogicLib.nsh"

!ifndef BUILD_UNINSTALLER
  !macro customPageAfterChangeDir
    ; electron-builder's directory-page hook adds the app subfolder. Silent
    ; updates already received an exact, validated /D path from the running app.
    !undef MUI_PAGE_CUSTOMFUNCTION_PRE
    !define MUI_PAGE_CUSTOMFUNCTION_PRE AimInstFilesPre
    Function AimInstFilesPre
      ${IfNot} ${Silent}
        Call instFilesPre
      ${EndIf}
    FunctionEnd
  !macroend

  ; Recovers from NSIS error code 2 ("Failed to uninstall old application files")
  ; when upgrading from older installers (v1.0.0 - v1.1.1) whose atomic dir
  ; rename fails on cross-volume installs (D:\ -> C:\Temp) or brief file locks.
  !macro AimRecoverFailedUninstall ROOT_KEY REG_ROOT
    ${If} ${Errors}
      ClearErrors
      DetailPrint `Uninstall was not successful. Not able to launch uninstaller!`
      Return
    ${EndIf}

    ${If} $R0 == 0
      Return
    ${EndIf}

    Push $R1
    Push $R2
    Push $R3
    Push $R4

    StrCpy $R1 ""
    !insertmacro readReg $R1 ${ROOT_KEY} "${INSTALL_REGISTRY_KEY}" InstallLocation
    ${If} $R1 == ""
      StrCpy $R2 ""
      !insertmacro readReg $R2 ${ROOT_KEY} "${UNINSTALL_REGISTRY_KEY}" UninstallString
      ${If} $R2 == ""
        !ifdef UNINSTALL_REGISTRY_KEY_2
          !insertmacro readReg $R2 ${ROOT_KEY} "${UNINSTALL_REGISTRY_KEY_2}" UninstallString
        !endif
      ${EndIf}
      ${If} $R2 != ""
        !insertmacro GetInQuotes $R2 "$R2"
        ${If} $R2 != ""
          Push $R2
          Call GetFileParent
          Pop $R1
        ${EndIf}
      ${EndIf}
    ${EndIf}

    ; Safety check: never touch drive roots (e.g. "C:\") or folders without Vaim files.
    StrLen $R2 "$R1"
    StrCpy $R4 "0"
    ${If} $R2 > 3
      ${If} ${FileExists} "$R1\${APP_EXECUTABLE_FILENAME}"
      ${OrIf} ${FileExists} "$R1\resources\app.asar"
      ${OrIf} ${FileExists} "$R1\${UNINSTALL_FILENAME}"
        StrCpy $R4 "1"
      ${EndIf}
    ${EndIf}

    ${If} $R4 == "1"
      DetailPrint `Recovering from uninstaller error $R0 in "$R1"...`
      SetOutPath $TEMP
      StrCpy $R3 0
      ${Do}
        ${If} $R3 == 0
        ${OrIf} $R3 == 3
        ${OrIf} $R3 == 7
          nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "Get-CimInstance -ClassName Win32_Process | ? { $$_.Path -and $$_.Path.StartsWith('$R1', 'CurrentCultureIgnoreCase') } | % { Stop-Process -Id $$_.ProcessId -Force -ErrorAction SilentlyContinue }"`
          Pop $R2
          ${If} $R2 != 0
            nsExec::Exec `"$SYSDIR\cmd.exe" /C taskkill /F /IM "${APP_EXECUTABLE_FILENAME}"`
            Pop $R2
          ${EndIf}
          Sleep 400
        ${EndIf}

        ClearErrors
        RMDir /r "$R1"

        ${IfNot} ${FileExists} "$R1\${APP_EXECUTABLE_FILENAME}"
        ${AndIfNot} ${FileExists} "$R1\resources\app.asar"
          ${ExitDo}
        ${EndIf}

        IntOp $R3 $R3 + 1
        ${If} $R3 >= 15
          ${ExitDo}
        ${EndIf}
        Sleep 500
      ${Loop}
    ${EndIf}

    ${If} $R1 == ""
    ${OrIf} $R4 == "0"
    ${OrIfNot} ${FileExists} "$R1\${APP_EXECUTABLE_FILENAME}"
      ${If} $R1 == ""
      ${OrIf} $R4 == "0"
      ${OrIfNot} ${FileExists} "$R1\resources\app.asar"
        DeleteRegKey ${REG_ROOT} "${UNINSTALL_REGISTRY_KEY}"
        !ifdef UNINSTALL_REGISTRY_KEY_2
          DeleteRegKey ${REG_ROOT} "${UNINSTALL_REGISTRY_KEY_2}"
        !endif
        DeleteRegKey ${REG_ROOT} "${INSTALL_REGISTRY_KEY}"
        ClearErrors
        Pop $R4
        Pop $R3
        Pop $R2
        Pop $R1
        Return
      ${EndIf}
    ${EndIf}

    Pop $R4
    Pop $R3
    Pop $R2
    Pop $R1

    MessageBox MB_OK|MB_ICONEXCLAMATION "$(uninstallFailed): $R0"
    DetailPrint `Uninstall was not successful. Uninstaller error code: $R0.`
    SetErrorLevel 2
    Quit
  !macroend

  !macro customUnInstallCheck
    !insertmacro AimRecoverFailedUninstall SHELL_CONTEXT SHELL_CONTEXT
  !macroend

  !macro customUnInstallCheckCurrentUser
    !insertmacro AimRecoverFailedUninstall HKEY_CURRENT_USER HKCU
  !macroend
!endif

; Replaces the uninstall welcome page, before any files are removed.
; Silent upgrades never visit this page and always keep the profile.
!ifdef BUILD_UNINSTALLER
  Var aimRemoveData
  Var aimKeepRadio
  Var aimDeleteRadio

  !macro customUnWelcomePage
    UninstPage custom un.AimDataPage un.AimDataPageLeave

  Function un.AimDataPage
    ${If} ${isUpdated}
      Abort
    ${EndIf}
    ${If} ${Silent}
      Abort
    ${EndIf}
    !insertmacro MUI_HEADER_TEXT "Uninstall Vaim" "Choose what to do with your saved settings."
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}
    ${NSD_CreateLabel} 0 0 100% 35u "Vaim will be removed from this computer. You can keep your settings for the next time you install it, or remove your local data too."
    Pop $0
    ${NSD_CreateRadioButton} 0 48u 100% 18u "Keep my settings and training data (recommended)"
    Pop $aimKeepRadio
    ${NSD_CreateRadioButton} 0 75u 100% 18u "Delete my settings and all local Vaim data"
    Pop $aimDeleteRadio
    ${If} $aimRemoveData == ${BST_CHECKED}
      ${NSD_Check} $aimDeleteRadio
    ${Else}
      ${NSD_Check} $aimKeepRadio
    ${EndIf}
    ${NSD_CreateLabel} 12u 101u 95% 36u "Deleting includes saved settings, scores, custom drills and local backups. Exported backups and your VALORANT files are not affected."
    Pop $0
    nsDialogs::Show
  FunctionEnd

  Function un.AimDataPageLeave
    ${NSD_GetState} $aimDeleteRadio $aimRemoveData
  FunctionEnd
  !macroend

  !macro customRemoveFiles
    ; Replace electron-builder's default atomic directory rename: moving files
    ; to $PLUGINSDIR fails across drives (D:\Vaim -> C:\Temp) and lacks retry.
    SetOutPath $TEMP
    Push $R9
    Push $R8
    StrCpy $R9 0
    ${Do}
      ClearErrors
      RMDir /r "$INSTDIR"

      ${IfNot} ${FileExists} "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
      ${AndIfNot} ${FileExists} "$INSTDIR\resources\app.asar"
        ${ExitDo}
      ${EndIf}

      IntOp $R9 $R9 + 1
      ${If} $R9 >= 15
        ${ExitDo}
      ${EndIf}

      ${If} $R9 == 3
      ${OrIf} $R9 == 7
        nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "Get-CimInstance -ClassName Win32_Process | ? { $$_.Path -and $$_.Path.StartsWith('$INSTDIR', 'CurrentCultureIgnoreCase') } | % { Stop-Process -Id $$_.ProcessId -Force -ErrorAction SilentlyContinue }"`
        Pop $R8
        ${If} $R8 != 0
          nsExec::Exec `"$SYSDIR\cmd.exe" /C taskkill /F /IM "${APP_EXECUTABLE_FILENAME}"`
          Pop $R8
        ${EndIf}
      ${EndIf}

      Sleep 500
    ${Loop}

    ${If} ${FileExists} "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
    ${OrIf} ${FileExists} "$INSTDIR\resources\app.asar"
      Pop $R8
      Pop $R9
      ${IfNot} ${isUpdated}
        RMDir /r /REBOOTOK "$INSTDIR"
      ${Else}
        Abort `Core files in "$INSTDIR" are still locked.`
      ${EndIf}
    ${Else}
      Pop $R8
      Pop $R9
    ${EndIf}
  !macroend

  !macro customUnInstall
    ${IfNot} ${isUpdated}
    ${AndIfNot} ${Silent}
    ${AndIf} $aimRemoveData == ${BST_CHECKED}
      ; Electron profiles belong to the current user, even for all-users installs.
      SetShellVarContext current
      RMDir /r "$APPDATA\Vaim"
      RMDir /r "$APPDATA\vaim"
      RMDir /r "$APPDATA\Vaim-Backups"
      ${If} $installMode == "all"
        SetShellVarContext all
      ${EndIf}
    ${EndIf}
  !macroend
!endif
