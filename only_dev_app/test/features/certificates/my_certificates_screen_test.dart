import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/features/certificates/model/certificate_model.dart';
import 'package:only_dev_app/features/certificates/provider/certificates_provider.dart';
import 'package:only_dev_app/features/certificates/view/my_certificates_screen.dart';

class _FakeCertificatesNotifier extends StateNotifier<CertificatesState>
    implements CertificatesNotifier {
  _FakeCertificatesNotifier(super.state);

  @override
  Future<void> loadMyCertificates() async {}

  @override
  Future<CertificateModel?> claimCertificate(String courseId) async => null;
}

void main() {
  testWidgets('MyCertificatesScreen renders empty state when no certificates',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          certificatesProvider.overrideWith(
            (ref) => _FakeCertificatesNotifier(const CertificatesState()),
          ),
        ],
        child: const MaterialApp(home: MyCertificatesScreen()),
      ),
    );

    expect(find.text('My Certificates'), findsOneWidget);
    expect(find.text('No Certificates Yet'), findsOneWidget);
  });

  testWidgets('MyCertificatesScreen renders certificate code and course title',
      (tester) async {
    const cert = CertificateModel(
      id: 'c1',
      certificateCode: 'OD-2026-A2B66E41',
      status: 'active',
      courseTitle: 'Master Flutter',
      issuedAt: '2026-12-02T00:00:00.000Z',
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          certificatesProvider.overrideWith(
            (ref) => _FakeCertificatesNotifier(
              const CertificatesState(items: [cert]),
            ),
          ),
        ],
        child: const MaterialApp(home: MyCertificatesScreen()),
      ),
    );

    expect(find.text('Master Flutter'), findsOneWidget);
    expect(find.text('OD-2026-A2B66E41'), findsOneWidget);
    expect(find.text('Active'), findsOneWidget);
  });
}
