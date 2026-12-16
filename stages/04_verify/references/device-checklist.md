# Device checklist - checks every feature passes

Test phone: Samsung Galaxy S23 Ultra, One UI 9, Android 17. iOS: when a friend's iPhone is available (see `_shared/tech-stack.md`). Record only failures in the test report.

1. Large screen (S23 Ultra) and a small screen (a friend's phone, or Android display size set to its largest): nothing clipped, nothing overlapping.
2. Dark mode (default) and light mode both readable.
3. Largest system font size: text wraps; it doesn't truncate important numbers.
4. Kill the app mid-task and reopen it: no logged data lost.
5. Airplane mode: everything works (the app is offline only).
6. Keyboard open: the focused input stays visible.
7. Android back gesture and button / iOS swipe-back go where the user expects.
8. Status bar, camera cutout and gesture bar: no content hidden under them.
9. One-handed use with a sweaty thumb: main actions are big and reachable.
10. kg and lb: every weight shows in the unit chosen in settings.
