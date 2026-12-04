import 'package:flutter_easyloading/flutter_easyloading.dart';
import 'package:material_ui/material_ui.dart';
import '../widgets/loadings-widget/custom_cirular_progress_indicator.dart';

void configEasyLoading() {
  EasyLoading.instance
    ..textColor = Colors.white
    ..backgroundColor = Colors.black
    ..progressColor = Colors.white
    ..indicatorWidget = customCirularProgress()
    ..boxShadow = <BoxShadow>[]
    ..loadingStyle = EasyLoadingStyle.light
    ..indicatorColor = Colors.blue
    ..maskColor = Colors.black.withValues(alpha: .3)
    ..maskType = EasyLoadingMaskType.custom
    ..radius = 10
    ..indicatorSize = 70
    ..loadingStyle = EasyLoadingStyle.custom
    ..userInteractions = false
    ..dismissOnTap = true;
}
