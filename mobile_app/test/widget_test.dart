import 'package:flutter_test/flutter_test.dart';
import 'package:tuyendung_ai_mobile/main.dart';

void main() {
  testWidgets('TuyendungAiApp smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const TuyendungAiApp());
    expect(find.byType(TuyendungAiApp), findsOneWidget);
  });
}
