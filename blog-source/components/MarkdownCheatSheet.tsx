import MarkdownView from './MarkdownView';

// Each example is rendered with the same MarkdownView as the preview,
// so the "Result" column always matches what the editor will show.
const EXAMPLES: { label: string; source: string }[] = [
  { label: 'Heading', source: '## Heading' },
  { label: 'Bold', source: '**bold**' },
  { label: 'Italic', source: '*italic*' },
  { label: 'Strikethrough', source: '~~strike~~' },
  { label: 'Link', source: '[text](https://example.com)' },
  { label: 'Image', source: '![alt text](https://example.com/a.png)' },
  { label: 'Inline code', source: '`code`' },
  { label: 'Code block', source: '```js\nconst a = 1;\n```' },
  { label: 'Quote', source: '> quoted text' },
  { label: 'Bullet list', source: '- item one\n- item two' },
  { label: 'Numbered list', source: '1. first\n2. second' },
  { label: 'Checklist', source: '- [x] done\n- [ ] todo' },
  { label: 'Table', source: '| a | b |\n|---|---|\n| 1 | 2 |' },
  { label: 'Divider', source: '---' },
];

export default function MarkdownCheatSheet() {
  return (
    <div className="mb-4 p-4 border rounded-lg text-sm" aria-label="Markdown cheat sheet">
      <table className="w-full">
        <thead>
          <tr className="text-left text-gray-500 dark:text-gray-400">
            <th className="pb-2 pr-4 font-medium">What</th>
            <th className="pb-2 pr-4 font-medium">You type</th>
            <th className="pb-2 font-medium">Result</th>
          </tr>
        </thead>
        <tbody>
          {EXAMPLES.map((e) => (
            <tr key={e.label} className="align-top border-t">
              <td className="py-2 pr-4 whitespace-nowrap">{e.label}</td>
              <td className="py-2 pr-4">
                <pre className="font-mono text-xs whitespace-pre-wrap">{e.source}</pre>
              </td>
              <td className="py-2">
                <MarkdownView source={e.source} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-gray-500 dark:text-gray-400">
        Leave a blank line between paragraphs. Raw HTML is not rendered.
      </p>
    </div>
  );
}
