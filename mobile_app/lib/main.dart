import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'core/theme/app_theme.dart';
import 'screens/main_navigation_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);
  runApp(const TuyendungAiApp());
}

class TuyendungAiApp extends StatefulWidget {
  const TuyendungAiApp({super.key});

  @override
  State<TuyendungAiApp> createState() => _TuyendungAiAppState();
}

class _TuyendungAiAppState extends State<TuyendungAiApp> {
  ThemeMode _themeMode = ThemeMode.light;

  void _toggleTheme(bool isDark) {
    setState(() {
      _themeMode = isDark ? ThemeMode.dark : ThemeMode.light;
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tuyển Dụng Việt AI - Mobile App',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: _themeMode,
      builder: (context, child) {
        if (child == null) return const SizedBox.shrink();
        return LayoutBuilder(
          builder: (context, constraints) {
            if (constraints.maxWidth <= 520) return child;
            return _PhonePreviewShell(
              maxHeight: constraints.maxHeight,
              child: child,
            );
          },
        );
      },
      home: MainNavigationScreen(
        onThemeToggle: _toggleTheme,
        isDarkMode: _themeMode == ThemeMode.dark,
      ),
    );
  }
}

class _PhonePreviewShell extends StatelessWidget {
  final double maxHeight;
  final Widget child;

  const _PhonePreviewShell({
    required this.maxHeight,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    final phoneHeight = (maxHeight - 24).clamp(640.0, 844.0);
    const phoneWidth = 390.0;

    return Container(
      decoration: const BoxDecoration(
        gradient: RadialGradient(
          center: Alignment.center,
          radius: 1.1,
          colors: [Color(0xFF1A2138), Color(0xFF0A0D16)],
        ),
      ),
      child: Center(
        child: Container(
          width: phoneWidth,
          height: phoneHeight,
          decoration: BoxDecoration(
            color: const Color(0xFF111318),
            borderRadius: BorderRadius.circular(46),
            border: Border.all(color: const Color(0xFF33394A), width: 6),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.65),
                blurRadius: 48,
                spreadRadius: 4,
                offset: const Offset(0, 20),
              ),
              BoxShadow(
                color: const Color(0xFFE11D48).withValues(alpha: 0.14),
                blurRadius: 60,
                spreadRadius: -8,
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(40),
            child: Column(
              children: [
                // Simulated Mobile Status Bar + Dynamic Island
                Container(
                  height: 36,
                  color: Theme.of(context).scaffoldBackgroundColor,
                  padding: const EdgeInsets.symmetric(horizontal: 22),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        '09:41',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          decoration: TextDecoration.none,
                        ),
                      ),
                      Container(
                        width: 96,
                        height: 22,
                        decoration: BoxDecoration(
                          color: Colors.black,
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      const Row(
                        children: [
                          Icon(Icons.signal_cellular_alt, size: 14),
                          SizedBox(width: 4),
                          Icon(Icons.wifi, size: 14),
                          SizedBox(width: 4),
                          Icon(Icons.battery_full, size: 15),
                        ],
                      ),
                    ],
                  ),
                ),
                // Actual Mobile App Viewport
                Expanded(
                  child: MediaQuery(
                    data: MediaQuery.of(context).copyWith(
                      size: Size(phoneWidth - 12, phoneHeight - 54),
                      padding: EdgeInsets.zero,
                    ),
                    child: child,
                  ),
                ),
                // Home Indicator
                Container(
                  height: 18,
                  color: Theme.of(context).scaffoldBackgroundColor,
                  alignment: Alignment.center,
                  child: Container(
                    width: 118,
                    height: 4,
                    decoration: BoxDecoration(
                      color: Colors.grey.withValues(alpha: 0.45),
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

