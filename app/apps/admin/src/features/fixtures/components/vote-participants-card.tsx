'use client';

import { useState } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { VoteParticipant } from '@/lib/vote-participants';
import { toCsv } from '@/lib/csv';

type Props = {
  participants: VoteParticipant[];
  roundId: string;
};

const HEADERS = ['Navn', 'Email', 'Stemte på', 'Tidspunkt'];

function toRows(p: VoteParticipant[]): string[][] {
  return p.map((x) => [
    x.name,
    x.email,
    x.votedFor ?? '',
    new Date(x.votedAt).toLocaleString('da-DK')
  ]);
}

export function VoteParticipantsCard({ participants, roundId }: Props) {
  const [copied, setCopied] = useState(false);
  if (participants.length === 0) return null;

  const rows = toRows(participants);

  function download() {
    const csv = toCsv(HEADERS, rows);
    const blob = new Blob(['﻿' + csv], {
      type: 'text/csv;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ugens-spiller-deltagere-round-${roundId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(toCsv(HEADERS, rows));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ugens spiller — deltagere ({participants.length})</CardTitle>
        <CardDescription>
          Brugere der har stemt i denne runde. Brug listen til at tilføje dem i en
          lodtrækning.
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-3'>
        <div className='flex gap-2'>
          <Button type='button' variant='outline' size='sm' onClick={copy}>
            {copied ? 'Kopieret ✓' : 'Kopiér'}
          </Button>
          <Button type='button' variant='outline' size='sm' onClick={download}>
            Download CSV
          </Button>
        </div>
        <div className='max-h-[360px] overflow-auto rounded-md border'>
          <table className='w-full text-sm'>
            <thead className='bg-muted/50 sticky top-0'>
              <tr>
                {HEADERS.map((h) => (
                  <th key={h} className='px-3 py-2 text-left font-medium'>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {participants.map((p, i) => (
                <tr key={`${p.email}-${i}`} className='border-t'>
                  <td className='px-3 py-2'>{p.name}</td>
                  <td className='text-muted-foreground px-3 py-2'>{p.email}</td>
                  <td className='px-3 py-2'>{p.votedFor ?? '—'}</td>
                  <td className='text-muted-foreground px-3 py-2'>
                    {new Date(p.votedAt).toLocaleString('da-DK')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
