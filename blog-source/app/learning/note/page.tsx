import { Suspense } from 'react';
import NoteView from '@/components/NoteView';

export const metadata = { title: 'Note | Luwei (Luis) Lin' };

export default function NotePage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <div className="max-w-6xl mx-auto">
        <Suspense fallback={<p className="text-gray-500">Loading…</p>}>
          <NoteView />
        </Suspense>
      </div>
    </div>
  );
}
