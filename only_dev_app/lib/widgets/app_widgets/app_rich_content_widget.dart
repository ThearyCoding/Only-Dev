import 'package:flutter/gestures.dart';
import 'package:material_ui/material_ui.dart';
import 'package:only_dev_app/widgets/textfield/app_text_loupe.dart';
import 'package:url_launcher/url_launcher.dart';

/// Pure native Flutter rich-text renderer supporting HTML tags (including
/// `<table>`, `<tr>`, `<th>`, `<td>`), Markdown formatting (headings, bold,
/// italic, inline code, links, lists, GFM tables), and clickable URLs without
/// third-party text-parsing packages.
class AppRichContentWidget extends StatefulWidget {
  final String content;
  final TextStyle? baseStyle;

  const AppRichContentWidget({
    super.key,
    required this.content,
    this.baseStyle,
  });

  @override
  State<AppRichContentWidget> createState() => _AppRichContentWidgetState();
}

sealed class _ContentBlock {}

class _TextBlock extends _ContentBlock {
  final String text;
  _TextBlock(this.text);
}

class _TableBlock extends _ContentBlock {
  final List<List<String>> rows;
  final bool hasHeader;
  _TableBlock({required this.rows, required this.hasHeader});
}

class _AppRichContentWidgetState extends State<AppRichContentWidget> {
  final List<TapGestureRecognizer> _recognizers = [];

  @override
  void dispose() {
    _disposeRecognizers();
    super.dispose();
  }

  void _disposeRecognizers() {
    for (final recognizer in _recognizers) {
      recognizer.dispose();
    }
    _recognizers.clear();
  }

  Future<void> _openUrl(String rawUrl) async {
    final uri = Uri.tryParse(rawUrl);
    if (uri != null && await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  String _normalizeHtmlToMarkdown(String input) {
    var text = input.replaceAll('\r\n', '\n');
    text = text.replaceAll(RegExp(r'<br\s*/?>', caseSensitive: false), '\n');
    text = text.replaceAll(RegExp(r'</p\s*>', caseSensitive: false), '\n\n');
    text = text.replaceAll(RegExp(r'<p[^>]*>', caseSensitive: false), '');
    text = text.replaceAllMapped(
      RegExp(
        r'<a\s+[^>]*href=["\x27]([^"\x27]+)["\x27][^>]*>(.*?)</a>',
        caseSensitive: false,
        dotAll: true,
      ),
      (m) => '[${m.group(2)?.trim() ?? ''}](${m.group(1) ?? ''})',
    );
    text = text.replaceAllMapped(
      RegExp(r'<(?:b|strong)>(.*?)</(?:b|strong)>',
          caseSensitive: false, dotAll: true),
      (m) => '**${m.group(1) ?? ''}**',
    );
    text = text.replaceAllMapped(
      RegExp(r'<(?:i|em)>(.*?)</(?:i|em)>', caseSensitive: false, dotAll: true),
      (m) => '*${m.group(1) ?? ''}*',
    );
    text = text.replaceAllMapped(
      RegExp(r'<code>(.*?)</code>', caseSensitive: false, dotAll: true),
      (m) => '`${m.group(1) ?? ''}`',
    );
    text = text.replaceAllMapped(
      RegExp(r'<li[^>]*>(.*?)</li>', caseSensitive: false, dotAll: true),
      (m) => '\n• ${m.group(1)?.trim() ?? ''}',
    );
    text = text.replaceAll(RegExp(r'<[^>]+>'), '');
    return text.trim();
  }

  _TableBlock? _parseHtmlTable(String tableHtml) {
    final rowMatches = RegExp(
      r'<tr[^>]*>(.*?)</tr>',
      caseSensitive: false,
      dotAll: true,
    ).allMatches(tableHtml);

    final rows = <List<String>>[];
    bool hasHeader = false;

    for (final rowMatch in rowMatches) {
      final rowContent = rowMatch.group(1) ?? '';
      final cellMatches = RegExp(
        r'<(th|td)[^>]*>(.*?)</\1>',
        caseSensitive: false,
        dotAll: true,
      ).allMatches(rowContent);

      final cells = <String>[];
      for (final cellMatch in cellMatches) {
        if ((cellMatch.group(1) ?? '').toLowerCase() == 'th') {
          hasHeader = true;
        }
        cells.add(_normalizeHtmlToMarkdown(cellMatch.group(2) ?? ''));
      }
      if (cells.isNotEmpty) {
        rows.add(cells);
      }
    }

    if (rows.isEmpty) return null;
    return _TableBlock(rows: rows, hasHeader: hasHeader);
  }

  List<_ContentBlock> _parseBlocks(String rawContent) {
    final blocks = <_ContentBlock>[];
    final htmlTableRegex = RegExp(
      r'<table[^>]*>.*?</table>',
      caseSensitive: false,
      dotAll: true,
    );

    int lastIndex = 0;
    for (final match in htmlTableRegex.allMatches(rawContent)) {
      if (match.start > lastIndex) {
        _appendTextWithMarkdownTables(
          rawContent.substring(lastIndex, match.start),
          blocks,
        );
      }
      final parsedTable = _parseHtmlTable(match.group(0)!);
      if (parsedTable != null) {
        blocks.add(parsedTable);
      }
      lastIndex = match.end;
    }

    if (lastIndex < rawContent.length) {
      _appendTextWithMarkdownTables(
        rawContent.substring(lastIndex),
        blocks,
      );
    }

    return blocks;
  }

  void _appendTextWithMarkdownTables(
    String segment,
    List<_ContentBlock> blocks,
  ) {
    final normalized = _normalizeHtmlToMarkdown(segment);
    if (normalized.isEmpty) return;

    final lines = normalized.split('\n');
    final textBuffer = <String>[];

    void flushTextBuffer() {
      final joined = textBuffer.join('\n').trim();
      if (joined.isNotEmpty) {
        blocks.add(_TextBlock(joined));
      }
      textBuffer.clear();
    }

    final separatorRegex =
        RegExp(r'^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$');

    int i = 0;
    while (i < lines.length) {
      final line = lines[i].trim();
      final nextLine = (i + 1 < lines.length) ? lines[i + 1].trim() : '';

      if (line.contains('|') && separatorRegex.hasMatch(nextLine)) {
        flushTextBuffer();
        final rows = <List<String>>[];
        rows.add(_splitMarkdownRow(line));
        i += 2; // Skip header + separator row
        while (i < lines.length && lines[i].trim().contains('|')) {
          rows.add(_splitMarkdownRow(lines[i].trim()));
          i++;
        }
        blocks.add(_TableBlock(rows: rows, hasHeader: true));
        continue;
      }

      textBuffer.add(lines[i]);
      i++;
    }

    flushTextBuffer();
  }

  List<String> _splitMarkdownRow(String row) {
    var trimmed = row.trim();
    if (trimmed.startsWith('|')) trimmed = trimmed.substring(1);
    if (trimmed.endsWith('|')) {
      trimmed = trimmed.substring(0, trimmed.length - 1);
    }
    return trimmed.split('|').map((cell) => cell.trim()).toList();
  }

  List<InlineSpan> _parseInline(
    String text,
    TextStyle baseStyle,
    Color linkColor,
    Color codeBgColor,
  ) {
    final spans = <InlineSpan>[];
    final tokenRegex = RegExp(
      r'(\[[^\]]+\]\(https?://[^\s)]+\))' // [label](url)
      r'|(\*\*[^*]+\*\*)' // **bold**
      r'|(`[^`]+`)' // `code`
      r'|(\*[^*\n]+\*)' // *italic*
      r'|(https?://[^\s<>\)\]]+)', // bare url
    );

    int lastIndex = 0;
    for (final match in tokenRegex.allMatches(text)) {
      if (match.start > lastIndex) {
        spans.add(TextSpan(
          text: text.substring(lastIndex, match.start),
          style: baseStyle,
        ));
      }

      final token = match.group(0)!;
      if (token.startsWith('[')) {
        final linkMatch =
            RegExp(r'^\[([^\]]+)\]\(([^)]+)\)$').firstMatch(token);
        if (linkMatch != null) {
          final label = linkMatch.group(1)!;
          final url = linkMatch.group(2)!;
          final recognizer = TapGestureRecognizer()
            ..onTap = () => _openUrl(url);
          _recognizers.add(recognizer);
          spans.add(TextSpan(
            text: label,
            style: baseStyle.copyWith(
              color: linkColor,
              decoration: TextDecoration.underline,
            ),
            recognizer: recognizer,
          ));
        }
      } else if (token.startsWith('**') && token.endsWith('**')) {
        spans.add(TextSpan(
          text: token.substring(2, token.length - 2),
          style: baseStyle.copyWith(fontWeight: FontWeight.w700),
        ));
      } else if (token.startsWith('`') && token.endsWith('`')) {
        spans.add(TextSpan(
          text: ' ${token.substring(1, token.length - 1)} ',
          style: baseStyle.copyWith(
            fontFamily: 'monospace',
            fontSize: (baseStyle.fontSize ?? 14) - 1,
            backgroundColor: codeBgColor,
          ),
        ));
      } else if (token.startsWith('*') && token.endsWith('*')) {
        spans.add(TextSpan(
          text: token.substring(1, token.length - 1),
          style: baseStyle.copyWith(fontStyle: FontStyle.italic),
        ));
      } else if (token.startsWith('http://') || token.startsWith('https://')) {
        final recognizer = TapGestureRecognizer()
          ..onTap = () => _openUrl(token);
        _recognizers.add(recognizer);
        spans.add(TextSpan(
          text: token,
          style: baseStyle.copyWith(
            color: linkColor,
            decoration: TextDecoration.underline,
          ),
          recognizer: recognizer,
        ));
      }

      lastIndex = match.end;
    }

    if (lastIndex < text.length) {
      spans.add(TextSpan(
        text: text.substring(lastIndex),
        style: baseStyle,
      ));
    }
    return spans;
  }

  Widget _buildTextBlock(
    _TextBlock block,
    TextStyle defaultStyle,
    Color linkColor,
    Color codeBgColor,
  ) {
    final lines = block.text.split('\n');
    final lineSpans = <InlineSpan>[];

    for (int i = 0; i < lines.length; i++) {
      String line = lines[i];
      TextStyle lineStyle = defaultStyle;

      if (line.startsWith('### ')) {
        line = line.substring(4);
        lineStyle = defaultStyle.copyWith(
          fontSize: 15,
          fontWeight: FontWeight.w700,
        );
      } else if (line.startsWith('## ')) {
        line = line.substring(3);
        lineStyle = defaultStyle.copyWith(
          fontSize: 16,
          fontWeight: FontWeight.w700,
        );
      } else if (line.startsWith('# ')) {
        line = line.substring(2);
        lineStyle = defaultStyle.copyWith(
          fontSize: 17,
          fontWeight: FontWeight.w700,
        );
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        line = '• ${line.substring(2)}';
      }

      lineSpans.addAll(
        _parseInline(line, lineStyle, linkColor, codeBgColor),
      );
      if (i < lines.length - 1) {
        lineSpans.add(const TextSpan(text: '\n'));
      }
    }

    return SelectableText.rich(
      TextSpan(children: lineSpans),
      magnifierConfiguration: AppTextLoupe.configuration,
    );
  }

  Widget _buildTableBlock(
    _TableBlock block,
    TextStyle defaultStyle,
    Color linkColor,
    Color codeBgColor,
    bool isDark,
  ) {
    final int colCount =
        block.rows.fold<int>(0, (max, r) => r.length > max ? r.length : max);
    if (colCount == 0) return const SizedBox.shrink();

    final borderColor = isDark ? Colors.white12 : Colors.grey.shade300;
    final headerBg = isDark
        ? Colors.white.withValues(alpha: 0.08)
        : Colors.grey.shade200.withValues(alpha: 0.7);

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(8),
        child: Table(
          defaultColumnWidth: const IntrinsicColumnWidth(),
          border: TableBorder.all(color: borderColor, width: 1),
          children: List.generate(block.rows.length, (rowIndex) {
            final row = block.rows[rowIndex];
            final isHeader = block.hasHeader && rowIndex == 0;
            final cellStyle = isHeader
                ? defaultStyle.copyWith(
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  )
                : defaultStyle.copyWith(fontSize: 13);

            return TableRow(
              decoration: BoxDecoration(
                color: isHeader ? headerBg : Colors.transparent,
              ),
              children: List.generate(colCount, (colIndex) {
                final cellText = colIndex < row.length ? row[colIndex] : '';
                return Padding(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  child: SelectableText.rich(
                    TextSpan(
                      children: _parseInline(
                        cellText,
                        cellStyle,
                        linkColor,
                        codeBgColor,
                      ),
                    ),
                    magnifierConfiguration: AppTextLoupe.configuration,
                  ),
                );
              }),
            );
          }),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    _disposeRecognizers();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final defaultStyle = widget.baseStyle ??
        TextStyle(
          fontSize: 14,
          height: 1.55,
          color: isDark ? Colors.white.withValues(alpha: 0.87) : Colors.black87,
        );
    final linkColor = Theme.of(context).colorScheme.primary;
    final codeBgColor =
        isDark ? Colors.white.withValues(alpha: 0.1) : Colors.grey.shade200;

    final blocks = _parseBlocks(widget.content);
    if (blocks.length == 1 && blocks.first is _TextBlock) {
      return _buildTextBlock(
        blocks.first as _TextBlock,
        defaultStyle,
        linkColor,
        codeBgColor,
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (int i = 0; i < blocks.length; i++) ...[
          if (blocks[i] is _TextBlock)
            _buildTextBlock(
              blocks[i] as _TextBlock,
              defaultStyle,
              linkColor,
              codeBgColor,
            )
          else if (blocks[i] is _TableBlock)
            _buildTableBlock(
              blocks[i] as _TableBlock,
              defaultStyle,
              linkColor,
              codeBgColor,
              isDark,
            ),
          if (i < blocks.length - 1) const SizedBox(height: 10),
        ],
      ],
    );
  }
}
