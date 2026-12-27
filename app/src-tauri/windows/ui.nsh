; The installer's window: the app's own look, light or dark like Windows, in
; the language chosen on it. Included by installer.nsi, which also places the
; pages. Every size here is for a screen at 100% and is scaled.

!define W 440
!define H 486
!define M 48                  ; side margin
!define IW 344                ; W - 2 * M

Var Lang                      ; a code from languages.nsh
Var LangName
Var LangPicked                ; 1 once the person chose one
Var Rtl
Var Dark
Var Dpi
Var Shortcut
Var JustClose
Var Page_
Var FontName
Var FontText
Var FontSmall
Var FontBold
Var FontPath
Var CancelText                ; "Close" here, "Cancel" in the uninstaller

MiscButtonText "< &Back" "&Next >" "$CancelText" "&Close"
Var GdiToken
Var LogoFile

Var cLogo
Var cName
Var cTag
Var cLangCap
Var cLangBox
Var cLangVal
Var cLangChev
Var cDirCap
Var cDirBox
Var cDirVal
Var cDirBtn
Var cTick
Var cTickText
Var cGo
Var cGoText
Var cNote
Var pTitle

Var ToneBack
Var ToneBox
Var TonePrimary
Var ToneMuted
Var ToneAccent
Var ToneOff

!include "${__FILEDIR__}\languages.nsh"

; ---------- colours ----------
; The app's own (styles.css), with the see-through ones already mixed with
; what is behind them. SetCtlColors only takes fixed values, hence the pairs.
!macro INK HWND DARKFG DARKBG LIGHTFG LIGHTBG
  ${If} $Dark = 1
    SetCtlColors ${HWND} ${DARKFG} ${DARKBG}
  ${Else}
    SetCtlColors ${HWND} ${LIGHTFG} ${LIGHTBG}
  ${EndIf}
!macroend
!define InkText '!insertmacro INK_TEXT'
!macro INK_TEXT HWND
  !insertmacro INK ${HWND} EEF0F3 101114 17171C FFFFFF
!macroend
!define InkMuted '!insertmacro INK_MUTED'
!macro INK_MUTED HWND
  !insertmacro INK ${HWND} 969AA5 101114 63656F FFFFFF
!macroend
!define InkBox '!insertmacro INK_BOX'
!macro INK_BOX HWND
  !insertmacro INK ${HWND} EEF0F3 222326 17171C F2F2F3
!macroend
!define InkLink '!insertmacro INK_LINK'
!macro INK_LINK HWND
  !insertmacro INK ${HWND} 5FB0FF 222326 0062D1 F2F2F3
!macroend
!define InkPrimary '!insertmacro INK_PRIMARY'
!macro INK_PRIMARY HWND
  !insertmacro INK ${HWND} 0E0F12 ECEEF1 FFFFFF 18181B
!macroend
!macro TONE OUT DARKC LIGHTC
  StrCpy ${OUT} ${LIGHTC}
  ${If} $Dark = 1
    StrCpy ${OUT} ${DARKC}
  ${EndIf}
!macroend

; ---------- sizes ----------
!define Px '!insertmacro PX'
!macro PX VAR
  IntOp ${VAR} ${VAR} * $Dpi
  IntOp ${VAR} ${VAR} / 96
!macroend

; Places a control, on the other side when the language reads right to left.
!define Place '!insertmacro PLACE'
!macro PLACE HWND X Y CW CH
  Push ${HWND}
  Push ${X}
  Push ${Y}
  Push ${CW}
  Push ${CH}
  Call Place
!macroend
Function Place
  Pop $R4
  Pop $R3
  Pop $R2
  Pop $R1
  Pop $R0
  ${If} $Rtl = 1
    IntOp $R1 ${W} - $R1
    IntOp $R1 $R1 - $R3
  ${EndIf}
  ${Px} $R1
  ${Px} $R2
  ${Px} $R3
  ${Px} $R4
  System::Call 'user32::SetWindowPos(p R0, p 0, i R1, i R2, i R3, i R4, i 0x14)' ; NOZORDER | NOACTIVATE
  System::Call 'user32::InvalidateRect(p R0, p 0, i 1)'
FunctionEnd

; Places a clickable text tightly around its words: X is where it is centred,
; or with SIDE "end" where it ends, or with "start" where it starts.
!define PlaceText '!insertmacro PLACE_TEXT'
!macro PLACE_TEXT HWND FONT SIDE X Y CH
  Push ${HWND}
  Push ${FONT}
  Push ${SIDE}
  Push ${X}
  Push ${Y}
  Push ${CH}
  Call PlaceText
!macroend
Function PlaceText
  Pop $R4 ; height
  Pop $R2 ; y
  Pop $R1 ; x
  Pop $R6 ; side
  Pop $R7 ; font
  Pop $R0 ; control
  System::Call 'user32::GetWindowTextW(p R0, w .R8, i 1024)'
  StrLen $R9 $R8
  System::Call 'user32::GetDC(p R0) p .R5'
  System::Call 'gdi32::SelectObject(p R5, p R7) p .s'
  System::Call '*(i 0, i 0) p .R3'
  System::Call 'gdi32::GetTextExtentPoint32W(p R5, w R8, i R9, p R3)'
  System::Call '*$R3(i .R8, i .R9)'
  System::Free $R3
  Pop $R3
  System::Call 'gdi32::SelectObject(p R5, p R3)'
  System::Call 'user32::ReleaseDC(p R0, p R5)'
  ${Px} $R1
  ${Px} $R2
  ${Px} $R4
  IntOp $R4 $R4 - $R9
  IntOp $R4 $R4 / 2
  IntOp $R2 $R2 + $R4
  IntOp $R8 $R8 + 2
  ${If} $R6 == "center"
    IntOp $R3 $R8 / 2
    IntOp $R1 $R1 - $R3
  ${ElseIf} $R6 == "end"
    IntOp $R1 $R1 - $R8
  ${EndIf}
  ${If} $Rtl = 1
    StrCpy $R3 ${W}
    ${Px} $R3
    IntOp $R1 $R3 - $R1
    IntOp $R1 $R1 - $R8
  ${EndIf}
  System::Call 'user32::SetWindowPos(p R0, p 0, i R1, i R2, i R8, i R9, i 0x14)'
  System::Call 'user32::InvalidateRect(p R0, p 0, i 1)'
FunctionEnd

!define SetText '!insertmacro SET_TEXT'
!macro SET_TEXT HWND TEXT
  System::Call 'user32::SetWindowTextW(p ${HWND}, w "${TEXT}")'
!macroend

; Sentences read in the language's own direction, centred or not.
!define Reading '!insertmacro READING'
!macro READING HWND
  System::Call 'user32::GetWindowLongW(p ${HWND}, i -20) i .R1'
  IntOp $R1 $R1 & 0xFFFFDFFF
  ${If} $Rtl = 1
    IntOp $R1 $R1 | 0x2000 ; WS_EX_RTLREADING
  ${EndIf}
  System::Call 'user32::SetWindowLongW(p ${HWND}, i -20, i R1)'
!macroend

; Left or right, to match the language.
!define Side '!insertmacro SIDE'
!macro SIDE HWND
  Push ${HWND}
  Call Side
!macroend
Function Side
  Pop $R0
  System::Call 'user32::GetWindowLongW(p R0, i -16) i .R1'
  IntOp $R1 $R1 & 0xFFFFFFFC
  ${If} $Rtl = 1
    IntOp $R1 $R1 | 2
  ${EndIf}
  System::Call 'user32::SetWindowLongW(p R0, i -16, i R1)'
FunctionEnd

!define Font '!insertmacro FONT'
!macro FONT VAR SIZE WEIGHT FACE
  StrCpy $R0 ${SIZE}
  ${Px} $R0
  IntOp $R0 0 - $R0
  System::Call 'gdi32::CreateFontW(i R0, i 0, i 0, i 0, i ${WEIGHT}, i 0, i 0, i 0, i 1, i 0, i 0, i 5, i 0, w "${FACE}") p .s'
  Pop ${VAR}
!macroend

; The fonts for the chosen language: Windows' own one for each script, as
; Segoe UI has no Chinese, Japanese or Thai and what stands in looks rough.
Function LoadFonts
  StrCpy $R2 "Segoe UI Variable Display"
  StrCpy $R1 "Segoe UI"
  ${If} $Lang == "ja"
    StrCpy $R1 "Yu Gothic UI"
  ${ElseIf} $Lang == "zh-CN"
    StrCpy $R1 "Microsoft YaHei UI"
  ${ElseIf} $Lang == "zh-TW"
    StrCpy $R1 "Microsoft JhengHei UI"
  ${ElseIf} $Lang == "th"
    StrCpy $R1 "Leelawadee UI"
  ${EndIf}
  ${If} $R1 != "Segoe UI"
    StrCpy $R2 $R1
  ${EndIf}
  ${Font} $FontName 25 600 "$R2"
  ${Font} $FontText 14 400 "$R1"
  ${Font} $FontSmall 12 400 "$R1"
  ${Font} $FontBold 14 600 "$R1"
  ${Font} $FontPath 14 400 "Segoe UI" ; other fonts may draw \ as a yen sign
FunctionEnd

; ---------- drawing (GDI+, smooth at any scale) ----------
; Fills a rounded box and returns it as a bitmap. MARK draws on top of it:
; "" nothing, "tick" a check mark, "chevron" a small arrow, "logo" the logo.
; Colours are RRGGBB.
!define Draw '!insertmacro DRAW'
!macro DRAW OUT CW CH RADIUS FILL BACK MARK INKC
  Push ${CW}
  Push ${CH}
  Push ${RADIUS}
  Push ${FILL}
  Push ${BACK}
  Push "${MARK}"
  Push ${INKC}
  Call Draw
  Pop ${OUT}
!macroend
Function Draw
  Pop $R6 ; ink
  Pop $R5 ; mark
  Pop $R4 ; back
  Pop $R3 ; fill
  Pop $R2 ; radius
  Pop $R1 ; height
  Pop $R0 ; width
  ${Px} $R0
  ${Px} $R1
  ${Px} $R2
  IntOp $R2 $R2 * 2
  System::Call 'gdiplus::GdipCreateBitmapFromScan0(i R0, i R1, i 0, i 0x26200A, p 0, *p .r8)'
  System::Call 'gdiplus::GdipGetImageGraphicsContext(p r8, *p .r9)'
  System::Call 'gdiplus::GdipSetSmoothingMode(p r9, i 4)'
  System::Call 'gdiplus::GdipSetPixelOffsetMode(p r9, i 4)'
  System::Call 'gdiplus::GdipSetInterpolationMode(p r9, i 7)'
  System::Call 'gdiplus::GdipGraphicsClear(p r9, i 0xFF$R4)'
  ${If} $R5 == "logo"
    System::Call 'gdiplus::GdipLoadImageFromFile(w "$LogoFile", *p .r7)'
    System::Call 'gdiplus::GdipDrawImageRectI(p r9, p r7, i 0, i 0, i R0, i R1)'
    System::Call 'gdiplus::GdipDisposeImage(p r7)'
  ${Else}
    ; Angles are floats; the plugin only passes whole numbers, so their bits.
    IntOp $R7 $R0 - $R2
    IntOp $R8 $R1 - $R2
    System::Call 'gdiplus::GdipCreatePath(i 0, *p .r7)'
    System::Call 'gdiplus::GdipAddPathArcI(p r7, i 0, i 0, i R2, i R2, i 0x43340000, i 0x42B40000)'
    System::Call 'gdiplus::GdipAddPathArcI(p r7, i R7, i 0, i R2, i R2, i 0x43870000, i 0x42B40000)'
    System::Call 'gdiplus::GdipAddPathArcI(p r7, i R7, i R8, i R2, i R2, i 0, i 0x42B40000)'
    System::Call 'gdiplus::GdipAddPathArcI(p r7, i 0, i R8, i R2, i R2, i 0x42B40000, i 0x42B40000)'
    System::Call 'gdiplus::GdipClosePathFigure(p r7)'
    System::Call 'gdiplus::GdipCreateSolidFill(i 0xFF$R3, *p .r6)'
    System::Call 'gdiplus::GdipFillPath(p r9, p r6, p r7)'
    System::Call 'gdiplus::GdipDeleteBrush(p r6)'
    System::Call 'gdiplus::GdipDeletePath(p r7)'
  ${EndIf}
  ${If} $R5 == "tick"
  ${OrIf} $R5 == "chevron"
    ; Three points, in hundredths of the box.
    ${If} $R5 == "tick"
      System::Call '*(i 28, i 52, i 44, i 67, i 73, i 35) p .r7'
    ${Else}
      System::Call '*(i 25, i 38, i 50, i 63, i 75, i 38) p .r7'
    ${EndIf}
    System::Call '*$7(i .r1, i .r2, i .r3, i .r4, i .r5, i .r6)'
    System::Free $7
    IntOp $1 $1 * $R0
    IntOp $3 $3 * $R0
    IntOp $5 $5 * $R0
    IntOp $2 $2 * $R1
    IntOp $4 $4 * $R1
    IntOp $6 $6 * $R1
    IntOp $1 $1 / 100
    IntOp $2 $2 / 100
    IntOp $3 $3 / 100
    IntOp $4 $4 / 100
    IntOp $5 $5 / 100
    IntOp $6 $6 / 100
    System::Call '*(i r1, i r2, i r3, i r4, i r5, i r6) p .r7'
    StrCpy $1 0x3FCCCCCD ; 1.6
    ${If} $Dpi >= 168
      StrCpy $1 0x404CCCCD ; 3.2
    ${ElseIf} $Dpi >= 132
      StrCpy $1 0x401CCCCD ; 2.45
    ${ElseIf} $Dpi >= 108
      StrCpy $1 0x40000000 ; 2
    ${EndIf}
    System::Call 'gdiplus::GdipCreatePen1(i 0xFF$R6, i r1, i 2, *p .r6)'
    System::Call 'gdiplus::GdipSetPenLineCap197819(p r6, i 2, i 2, i 2)'
    System::Call 'gdiplus::GdipSetPenLineJoin(p r6, i 2)'
    System::Call 'gdiplus::GdipDrawLinesI(p r9, p r6, p r7, i 3)'
    System::Call 'gdiplus::GdipDeletePen(p r6)'
    System::Free $7
  ${EndIf}
  System::Call 'gdiplus::GdipCreateHBITMAPFromBitmap(p r8, *p .r7, i 0xFF$R4)'
  System::Call 'gdiplus::GdipDeleteGraphics(p r9)'
  System::Call 'gdiplus::GdipDisposeImage(p r8)'
  Push $7
FunctionEnd

; Shows a drawn bitmap in a picture control, and frees the one before it.
!define Show '!insertmacro SHOW'
!macro SHOW HWND BMP
  SendMessage ${HWND} 0x172 0 ${BMP} $R0 ; STM_SETIMAGE
  System::Call 'gdi32::DeleteObject(p R0)'
!macroend

; ---------- the window ----------
Function LangDefault
  ; /LANG=de: an update started from the app says which one the app uses.
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/LANG=" $0
  ${If} ${Errors}
    System::Call 'kernel32::GetUserDefaultUILanguage() i .r1'
    System::Call 'kernel32::LCIDToLocaleName(i r1, w .r0, i 85, i 0)'
  ${EndIf}
  StrCpy $Lang ""
  Call LangFind
  ${If} $Lang == ""
    StrCpy $1 $0 2
    ${If} $1 == "zh"
      StrCpy $2 $0 "" 3
      StrCpy $0 "zh-CN"
      ${If} $2 == "HK"
      ${OrIf} $2 == "MO"
      ${OrIf} $2 == "TW"
        StrCpy $0 "zh-TW"
      ${EndIf}
      StrCpy $2 $2 4
      ${If} $2 == "Hant"
        StrCpy $0 "zh-TW"
      ${EndIf}
    ${ElseIf} $1 == "pt"
      StrCpy $0 "pt-BR"
    ${Else}
      StrCpy $0 $1
      StrCpy $2 $1
    ${EndIf}
    Call LangFind
  ${EndIf}
  ${If} $Lang == ""
    StrCpy $0 "en"
    Call LangFind
  ${EndIf}
  Call LoadTexts
  StrCpy $CancelText "$T_close"
FunctionEnd

; Sets $Lang and $LangName if there is a language with the code in $0.
Function LangFind
  !macro LANG_IS CODE NAME
    ${If} $0 == "${CODE}"
      StrCpy $Lang "${CODE}"
      StrCpy $LangName "${NAME}"
    ${EndIf}
  !macroend
  !insertmacro LANGUAGE_LIST LANG_IS
FunctionEnd

!define MUI_CUSTOMFUNCTION_GUIINIT WindowInit
Function WindowInit
  StrCpy $Shortcut 1
  StrCpy $LangPicked 0
  StrCpy $JustClose 0
  Call LangDefault

  ReadRegDWORD $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Themes\Personalize" "AppsUseLightTheme"
  StrCpy $Dark 0
  ${If} $0 == "0"
    StrCpy $Dark 1
  ${EndIf}
  !insertmacro TONE $ToneBack 101114 FFFFFF
  !insertmacro TONE $ToneBox 222326 F2F2F3
  !insertmacro TONE $TonePrimary ECEEF1 18181B
  !insertmacro TONE $ToneMuted 969AA5 63656F
  !insertmacro TONE $ToneAccent 2A93FF 007AFF
  !insertmacro TONE $ToneOff 323336 DDDDDF

  ; Stay as laid out if the window is dragged to a screen with another scale.
  System::Call 'user32::SetDialogDpiChangeBehavior(p $HWNDPARENT, i 1, i 1)'
  System::Call 'user32::GetDpiForWindow(p $HWNDPARENT) i .r0'
  StrCpy $Dpi $0
  ${If} $Dpi = 0
  ${OrIf} $Dpi == "error"
    System::Call 'user32::GetDC(p 0) p .r1'
    System::Call 'gdi32::GetDeviceCaps(p r1, i 88) i .s'
    Pop $Dpi
    System::Call 'user32::ReleaseDC(p 0, p r1)'
  ${EndIf}

  ; The title bar in the window's own colour (Windows 11), dark on dark.
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 20, *i $Dark, i 4)'
  !insertmacro TONE $0 0x141110 0xFFFFFF
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 35, *i r0, i 4)'
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 36, *i r0, i 4)'
  ; No small icon or title in it: the logo is right below. The taskbar keeps both.
  System::Call '*(i 3, i 3) p .r0' ; WTNCA_NODRAWCAPTION | WTNCA_NODRAWICON
  System::Call 'uxtheme::SetWindowThemeAttribute(p $HWNDPARENT, i 1, p r0, i 8)'
  System::Free $0
  ; Dark menus too.
  System::Call 'uxtheme::#135(i 1)'
  System::Call 'uxtheme::#136()'
  !insertmacro INK $HWNDPARENT EEF0F3 101114 17171C FFFFFF

  InitPluginsDir
  StrCpy $LogoFile "$PLUGINSDIR\logo.png"
  File "/oname=$LogoFile" "${__FILEDIR__}\..\icons\128x128@2x.png"
  System::Call '*(i 1, p 0, i 0, i 0) p .r0'
  System::Call 'gdiplus::GdiplusStartup(*p .s, p r0, p 0)'
  Pop $GdiToken
  System::Free $0

  Call LoadFonts

  ; Size the window and hide the standard buttons and lines. Next and Cancel
  ; stay in place unseen, so Enter and Esc keep working.
  !macro HIDE ID
    GetDlgItem $0 $HWNDPARENT ${ID}
    ShowWindow $0 ${SW_HIDE}
  !macroend
  !insertmacro HIDE 1
  !insertmacro HIDE 2
  !insertmacro HIDE 3
  !insertmacro HIDE 1028
  !insertmacro HIDE 1256
  !insertmacro HIDE 1034
  !insertmacro HIDE 1035
  !insertmacro HIDE 1036
  !insertmacro HIDE 1037
  !insertmacro HIDE 1038
  !insertmacro HIDE 1039
  !insertmacro HIDE 1045
  !insertmacro HIDE 1046
  ; NSIS shows Back again when installing fails: keep it out of the window.
  GetDlgItem $0 $HWNDPARENT 3
  System::Call 'user32::SetWindowPos(p r0, p 0, i -9999, i 0, i 0, i 0, i 0x15)'
  StrCpy $1 ${W}
  StrCpy $2 ${H}
  ${Px} $1
  ${Px} $2
  GetDlgItem $0 $HWNDPARENT 1018
  System::Call 'user32::SetWindowPos(p r0, p 0, i 0, i 0, i r1, i r2, i 0x14)'
  System::Call 'user32::GetWindowLongW(p $HWNDPARENT, i -16) i .r3'
  System::Call 'user32::GetWindowLongW(p $HWNDPARENT, i -20) i .r4'
  System::Call '*(i 0, i 0, i r1, i r2) p .r5'
  System::Call 'user32::AdjustWindowRectExForDpi(p r5, i r3, i 0, i r4, i $Dpi) i .r6'
  ${If} $6 == "error"
    System::Call 'user32::AdjustWindowRectEx(p r5, i r3, i 0, i r4)'
  ${EndIf}
  System::Call '*$5(i .r1, i .r2, i .r3, i .r4)'
  System::Free $5
  IntOp $3 $3 - $1
  IntOp $4 $4 - $2
  System::Call 'user32::GetSystemMetrics(i 0) i .r1'
  System::Call 'user32::GetSystemMetrics(i 1) i .r2'
  IntOp $1 $1 - $3
  IntOp $2 $2 - $4
  IntOp $1 $1 / 2
  IntOp $2 $2 / 2
  ; FRAMECHANGED, so the title bar is drawn again in its new colour.
  System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i r1, i r2, i r3, i r4, i 0x34)'
FunctionEnd

; ---------- first page: language, folder, shortcut ----------
!macro SWIFTDL_MAIN_PAGE
  Page custom MainPage MainLeave
!macroend

!define Label '!insertmacro LABEL'
!macro LABEL VAR FONT STYLE
  nsDialogs::CreateControl STATIC ${WS_CHILD}|${WS_VISIBLE}|${WS_CLIPSIBLINGS}|${SS_NOPREFIX}|${STYLE} 0 0 0 0 0 ""
  Pop ${VAR}
  SendMessage ${VAR} ${WM_SETFONT} ${FONT} 0
!macroend
!define Picture '!insertmacro PICTURE'
!macro PICTURE VAR CLICK
  nsDialogs::CreateControl STATIC ${WS_CHILD}|${WS_VISIBLE}|${WS_CLIPSIBLINGS}|${SS_BITMAP}|${SS_NOTIFY} 0 0 0 0 0 ""
  Pop ${VAR}
  !if "${CLICK}" != ""
    ${NSD_OnClick} ${VAR} ${CLICK}
  !endif
!macroend
; Text that can be clicked, reached with Tab and read aloud.
!define Clicky '!insertmacro CLICKY'
!macro CLICKY VAR FONT CLICK
  ${NSD_CreateLink} 0 0 10 10 ""
  Pop ${VAR}
  SendMessage ${VAR} ${WM_SETFONT} ${FONT} 0
  ${NSD_OnClick} ${VAR} ${CLICK}
!macroend

Function MainPage
  ${If} $PassiveMode = 1
    Abort
  ${EndIf}
  nsDialogs::Create 1018
  Pop $Page_
  !insertmacro INK $Page_ EEF0F3 101114 17171C FFFFFF

  ; Drawn from the front to the back.
  ${Clicky} $cLangVal $FontText PickLang
  ${InkBox} $cLangVal
  ${Clicky} $cDirBtn $FontBold PickDir
  ${InkLink} $cDirBtn
  ${Clicky} $cTickText $FontText ToggleShortcut
  ${InkText} $cTickText
  ${Clicky} $cGoText $FontBold GoNext
  ${InkPrimary} $cGoText
  ${Picture} $cLangChev PickLang
  ${Label} $cDirVal $FontText 0x8000 ; SS_PATHELLIPSIS
  ${InkBox} $cDirVal
  ${Label} $cName $FontName ${SS_CENTER}
  ${InkText} $cName
  ${Label} $cTag $FontText ${SS_CENTER}
  ${InkMuted} $cTag
  ${Label} $cLangCap $FontSmall 0
  ${InkMuted} $cLangCap
  ${Label} $cDirCap $FontSmall 0
  ${InkMuted} $cDirCap
  ${Label} $cNote $FontSmall ${SS_CENTER}
  ${InkMuted} $cNote
  ${Picture} $cLogo ""
  ${Picture} $cLangBox PickLang
  ${Picture} $cDirBox PickDir
  ${Picture} $cTick ToggleShortcut
  ${Picture} $cGo GoNext

  ${Draw} $0 60 60 0 $ToneBack $ToneBack "logo" $ToneBack
  ${Show} $cLogo $0
  ${Draw} $0 ${IW} 42 11 $ToneBox $ToneBack "" $ToneBox
  ${Show} $cLangBox $0
  ${Draw} $0 ${IW} 42 11 $ToneBox $ToneBack "" $ToneBox
  ${Show} $cDirBox $0
  ${Draw} $0 14 14 0 $ToneBox $ToneBox "chevron" $ToneMuted
  ${Show} $cLangChev $0
  ${Draw} $0 ${IW} 46 12 $TonePrimary $ToneBack "" $TonePrimary
  ${Show} $cGo $0

  ${SetText} $cName "${PRODUCTNAME}"
  Call MainTexts
  ${NSD_SetFocus} $cGoText
  nsDialogs::Show
FunctionEnd

; Puts every text of the first page in the chosen language, and each control
; where that language needs it.
Function MainTexts
  !macro REFONT HWND FONT
    SendMessage ${HWND} ${WM_SETFONT} ${FONT} 0
  !macroend
  !insertmacro REFONT $cTag $FontText
  !insertmacro REFONT $cLangCap $FontSmall
  !insertmacro REFONT $cLangVal $FontText
  !insertmacro REFONT $cDirCap $FontSmall
  !insertmacro REFONT $cDirVal $FontPath
  !insertmacro REFONT $cDirBtn $FontBold
  !insertmacro REFONT $cTickText $FontText
  !insertmacro REFONT $cGoText $FontBold
  !insertmacro REFONT $cNote $FontSmall
  ${SetText} $cTag "$T_tagline"
  ${SetText} $cLangCap "$T_choose"
  ${SetText} $cLangVal "$LangName"
  ${SetText} $cDirCap "$T_folder"
  ${SetText} $cDirVal "$INSTDIR"
  ${SetText} $cDirBtn "$T_change"
  ${SetText} $cTickText "$T_shortcut"
  ${SetText} $cGoText "$T_install"
  nsis_tauri_utils::FindProcessCurrentUser "${MAINBINARYNAME}.exe"
  Pop $0
  ${If} $0 = 0
    ${SetText} $cNote "$T_closing"
  ${EndIf}
  ${Reading} $cTag
  ${Reading} $cNote
  ${Side} $cLangCap
  ${Side} $cDirCap
  ${Side} $cDirVal

  ${Place} $cLogo 190 14 60 60
  ${Place} $cName ${M} 82 ${IW} 34
  ${Place} $cTag 30 121 380 40
  ${Place} $cLangCap ${M} 168 ${IW} 18
  ${Place} $cLangBox ${M} 188 ${IW} 42
  ${PlaceText} $cLangVal $FontText "start" 62 188 42
  ${Place} $cLangChev 364 202 14 14
  ${Place} $cDirCap ${M} 244 ${IW} 18
  ${Place} $cDirBox ${M} 264 ${IW} 42
  ${Place} $cDirVal 62 275 220 20
  ${PlaceText} $cDirBtn $FontBold "end" 378 264 42
  ${Place} $cTick ${M} 322 18 18
  ${PlaceText} $cTickText $FontText "start" 76 320 22
  ${Place} $cGo ${M} 360 ${IW} 46
  ${PlaceText} $cGoText $FontBold "center" 220 360 46
  ${Place} $cNote 30 418 380 52
  Call DrawTick
FunctionEnd

Function DrawTick
  ${If} $Shortcut = 1
    ${Draw} $0 18 18 5 $ToneAccent $ToneBack "tick" FFFFFF
  ${Else}
    ${Draw} $0 18 18 5 $ToneOff $ToneBack "" $ToneOff
  ${EndIf}
  ${Show} $cTick $0
FunctionEnd

Function ToggleShortcut
  Pop $0
  IntOp $Shortcut 1 - $Shortcut
  Call DrawTick
FunctionEnd

Function PickLang
  Pop $0
  System::Call 'user32::CreatePopupMenu() p .r0'
  StrCpy $1 0
  !macro LANG_ADD CODE NAME
    IntOp $1 $1 + 1
    StrCpy $2 0
    ${If} $Lang == "${CODE}"
      StrCpy $2 8 ; MF_CHECKED
    ${EndIf}
    System::Call 'user32::AppendMenuW(p r0, i r2, p r1, w "${NAME}")'
  !macroend
  !insertmacro LANGUAGE_LIST LANG_ADD
  System::Call '*(i, i, i, i) p .r3'
  System::Call 'user32::GetWindowRect($cLangBox, p r3)'
  System::Call '*$3(i .r4, i .r5, i .r6, i .r7)'
  System::Free $3
  ; TPM_RETURNCMD | TPM_NONOTIFY, right-aligned when reading right to left
  StrCpy $8 0x180
  ${If} $Rtl = 1
    StrCpy $8 0x188
    StrCpy $4 $6
  ${EndIf}
  IntOp $7 $7 + 4
  System::Call 'user32::TrackPopupMenu(p r0, i r8, i r4, i r7, i 0, p $HWNDPARENT, p 0) i .r9'
  System::Call 'user32::DestroyMenu(p r0)'
  ${If} $9 = 0
    Return
  ${EndIf}
  StrCpy $1 0
  !macro LANG_CHOSEN CODE NAME
    IntOp $1 $1 + 1
    ${If} $1 = $9
      StrCpy $Lang "${CODE}"
      StrCpy $LangName "${NAME}"
    ${EndIf}
  !macroend
  !insertmacro LANGUAGE_LIST LANG_CHOSEN
  StrCpy $LangPicked 1
  Call LoadTexts
  StrCpy $CancelText "$T_close"
  Call LoadFonts
  Call MainTexts
FunctionEnd

Function PickDir
  Pop $0
  nsDialogs::SelectFolderDialog "$T_folder" "$INSTDIR"
  Pop $0
  ${If} $0 == "error"
    Return
  ${EndIf}
  ; Always a folder of its own: uninstalling removes it.
  ${GetFileName} $0 $1
  ${If} $1 != "${PRODUCTNAME}"
    StrCpy $1 $0 1 -1
    ${If} $1 == "\"
      StrCpy $0 $0 -1
    ${EndIf}
    StrCpy $0 "$0\${PRODUCTNAME}"
  ${EndIf}
  StrCpy $INSTDIR $0
  ${SetText} $cDirVal "$INSTDIR"
FunctionEnd

Function GoNext
  Pop $0
  SendMessage $HWNDPARENT 0x408 1 0 ; the next page
FunctionEnd

Function MainLeave
FunctionEnd

; ---------- progress ----------
Function ProgressShow
  FindWindow $1 "#32770" "" $HWNDPARENT
  !insertmacro INK $1 EEF0F3 101114 17171C FFFFFF
  StrCpy $Page_ $1
  StrCpy $2 ${W}
  StrCpy $3 ${H}
  ${Px} $2
  ${Px} $3
  System::Call 'user32::SetWindowPos(p r1, p 0, i 0, i 0, i r2, i r3, i 0x14)'
  GetDlgItem $0 $1 1016 ; the log
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $1 1027 ; "Show details"
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $1 1006 ; the file being copied
  ShowWindow $0 ${SW_HIDE}
  ; MUI shows its buttons again on every page.
  GetDlgItem $0 $HWNDPARENT 1
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 2
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 3
  ShowWindow $0 ${SW_HIDE}

  ; A plain flat bar in the app's blue.
  GetDlgItem $5 $1 1004
  System::Call 'uxtheme::SetWindowTheme(p r5, w "", w "")'
  System::Call 'user32::SetWindowLongW(p r5, i -20, i 0)'
  System::Call 'user32::GetWindowLongW(p r5, i -16) i .r0'
  IntOp $0 $0 & 0xFF7FFFFF ; no border
  System::Call 'user32::SetWindowLongW(p r5, i -16, i r0)'
  !insertmacro TONE $0 0xFF932A 0xFF7A00 ; BBGGRR
  SendMessage $5 0x409 0 $0
  !insertmacro TONE $0 0x2C2928 0xEAE9E9
  SendMessage $5 0x2001 0 $0
  StrCpy $2 ${IW}
  StrCpy $3 8
  ${Px} $2
  ${Px} $3
  IntOp $2 $2 + 1
  IntOp $3 $3 + 1
  System::Call 'gdi32::CreateRoundRectRgn(i 0, i 0, i r2, i r3, i r3, i r3) p .r4'
  System::Call 'user32::SetWindowRgn(p r5, p r4, i 1)'
  ${Place} $5 ${M} 258 ${IW} 8

  ; Same place as on the first page would jump about: centred on its own.
  System::Call 'user32::CreateWindowExW(i 0, w "STATIC", w "", i 0x5000000E, i 0, i 0, i 0, i 0, p r1, p 0, p 0, p 0) p .s'
  Pop $cLogo
  ${Draw} $0 60 60 0 $ToneBack $ToneBack "logo" $ToneBack
  ${Show} $cLogo $0
  ${Place} $cLogo 190 130 60 60
  StrCpy $0 "$T_installing"
  ${If} $UpdateMode = 1
    StrCpy $0 "$T_updating"
  ${EndIf}
  System::Call 'user32::CreateWindowExW(i 0, w "STATIC", w r0, i 0x50000081, i 0, i 0, i 0, i 0, p $Page_, p 0, p 0, p 0) p .s'
  Pop $pTitle
  SendMessage $pTitle ${WM_SETFONT} $FontBold 0
  ${InkText} $pTitle
  ${Reading} $pTitle
  ${Place} $pTitle 30 214 380 24
FunctionEnd

; Runs as soon as installing ends, well or not.
Function ProgressDone
  IfAbort +2
    Return
  ; What went wrong is in the log: show it, with a button to close.
  ${SetText} $pTitle "$T_failed"
  ${Place} $cLogo 190 24 60 60
  ${Place} $pTitle 30 98 380 24
  GetDlgItem $0 $Page_ 1004
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $Page_ 1016
  !insertmacro TONE $1 0x262322 0xF3F2F2 ; BBGGRR
  SendMessage $0 0x1001 0 $1
  SendMessage $0 0x1026 0 $1
  !insertmacro TONE $1 0xF3F0EE 0x1C1717
  SendMessage $0 0x1024 0 $1
  ${If} $Dark = 1
    System::Call 'uxtheme::SetWindowTheme(p r0, w "DarkMode_Explorer", p 0)'
  ${EndIf}
  System::Call 'user32::GetWindowLongW(p r0, i -20) i .r1'
  IntOp $1 $1 & 0xFFFFFDFF ; no sunken edge
  System::Call 'user32::SetWindowLongW(p r0, i -20, i r1)'
  ${Place} $0 ${M} 134 ${IW} 262
  ShowWindow $0 ${SW_SHOW}
  ; NSIS's own Cancel button: it shows it again after this, with $CancelText.
  GetDlgItem $0 $HWNDPARENT 2
  SendMessage $0 ${WM_SETFONT} $FontText 0
  ${If} $Dark = 1
    System::Call 'uxtheme::SetWindowTheme(p r0, w "DarkMode_Explorer", p 0)'
  ${EndIf}
  ${Place} $0 160 418 120 36
  System::Call 'user32::SetWindowLongW(p $Page_, i -16, i 0x54000000)' ; clip what overlaps
  System::Call 'user32::SetWindowPos(p r0, p 0, i 0, i 0, i 0, i 0, i 0x43)'
FunctionEnd

; ---------- last page ----------
!macro SWIFTDL_FINISH_PAGE
  Page custom FinishPage FinishLeave
!macroend

Function FinishPage
  ${If} $PassiveMode = 1
    Abort
  ${EndIf}
  nsDialogs::Create 1018
  Pop $Page_
  !insertmacro INK $Page_ EEF0F3 101114 17171C FFFFFF
  ${Clicky} $cGoText $FontBold GoNext
  ${InkPrimary} $cGoText
  ${Clicky} $cTickText $FontBold CloseOnly
  ${InkBox} $cTickText
  ${Label} $cName $FontName ${SS_CENTER}
  ${InkText} $cName
  ${Picture} $cLogo ""
  ${Picture} $cGo GoNext
  ${Picture} $cTick CloseOnly

  ${Draw} $0 60 60 0 $ToneBack $ToneBack "logo" $ToneBack
  ${Show} $cLogo $0
  ${Draw} $0 ${IW} 46 12 $TonePrimary $ToneBack "" $TonePrimary
  ${Show} $cGo $0
  ${Draw} $0 ${IW} 46 12 $ToneBox $ToneBack "" $ToneBox
  ${Show} $cTick $0

  ${SetText} $cName "$T_ready"
  ${Reading} $cName
  ${SetText} $cGoText "$T_open"
  ${Reading} $cGoText
  ${SetText} $cTickText "$T_close"
  ${Place} $cLogo 190 130 60 60
  ${Place} $cName 10 206 420 40
  ${Place} $cGo ${M} 276 ${IW} 46
  ${PlaceText} $cGoText $FontBold "center" 220 276 46
  ${Place} $cTick ${M} 332 ${IW} 46
  ${PlaceText} $cTickText $FontBold "center" 220 332 46
  ${NSD_SetFocus} $cGoText
  nsDialogs::Show
FunctionEnd
Function CloseOnly
  Pop $0
  StrCpy $JustClose 1
  SendMessage $HWNDPARENT 0x408 1 0
FunctionEnd
Function FinishLeave
  ${If} $JustClose <> 1
    Call RunMainBinary
  ${EndIf}
FunctionEnd

!macro NSIS_HOOK_POSTINSTALL
  ${IfNot} ${Silent}
  ${AndIf} $PassiveMode <> 1
    ; The app reads this once, the next time it starts (i18n.rs).
    ${If} $LangPicked = 1
      WriteRegStr HKCU "Software\SwiftDL" "Language" "$Lang"
    ${EndIf}
    ${If} $Shortcut = 1
      Call CreateOrUpdateDesktopShortcut
    ${EndIf}
    SetAutoClose true
  ${EndIf}
!macroend
