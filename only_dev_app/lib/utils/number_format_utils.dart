/// Short human-readable counts: 950, 1.2K, 3.4M, 1B
/// (replaces the numeral package).
String formatCompactNumber(num value, {int digits = 1}) {
  const units = [(1e9, 'B'), (1e6, 'M'), (1e3, 'K')];
  final abs = value.abs();
  for (final (size, suffix) in units) {
    if (abs >= size) {
      var text = (value / size).toStringAsFixed(digits);
      if (text.contains('.')) {
        text = text.replaceFirst(RegExp(r'\.?0+$'), '');
      }
      return '$text$suffix';
    }
  }
  return value % 1 == 0 ? value.toInt().toString() : value.toString();
}
