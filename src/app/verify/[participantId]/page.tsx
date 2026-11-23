import { notFound } from 'next/navigation';
import VerifyResult from '@/components/results/VerifyResult';

export const dynamic = 'force-dynamic';

export default async function VerifyPage({
  params,
  searchParams,
}: {
  params: Promise<{ participantId: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { participantId } = await params;
  const query = await searchParams;
  if (!/^USR-\d{6}$/.test(participantId)) notFound();
  const token = typeof query.token === 'string' ? query.token : '';

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10">
      <VerifyResult participantId={participantId} initialToken={token} />
    </div>
  );
}
