import { Link } from 'react-router';
import { HeartHandshake, Phone, Users } from 'lucide-react';
import { Page } from '@/components/layout';
import { Card, SectionTitle } from '@/components/ui';
import { SUPPORT_LINES } from '@/content';

export default function Support() {
  return (
    <Page title="Get support" back>
      <div className="card border-rose/30 bg-rose-soft p-4">
        <p className="flex items-center gap-2 font-bold text-rose">
          <Phone className="size-5" /> If you are in danger right now
        </p>
        <p className="mt-1.5 text-[0.95rem]">
          If you are thinking about ending your life or harming yourself, or you feel unsafe, please call your local emergency number or a crisis line now, or go to the nearest emergency
          department. You deserve help, and you don&rsquo;t have to handle this alone.
        </p>
      </div>

      <SectionTitle>Crisis and support lines</SectionTitle>
      <Card className="p-0">
        <ul className="divide-y divide-border">
          {SUPPORT_LINES.map((l) => (
            <li key={l.name} className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{l.region}</p>
              <p className="font-semibold">{l.name}</p>
              <p className="text-[0.95rem] text-primary">{l.contact}</p>
            </li>
          ))}
        </ul>
      </Card>
      <p className="mt-2 text-xs text-muted">Numbers can change. Checked December 2026; please confirm the right number for where you live.</p>

      <SectionTitle>When to reach out to a professional</SectionTitle>
      <Card className="space-y-2 text-[0.95rem]">
        <p>This app can help you notice patterns and take small steps, but some things deserve more support. Consider talking to a doctor, psychologist or counsellor if:</p>
        <ul className="ml-5 list-disc space-y-1 text-muted">
          <li>exhaustion, low mood or anxiety last for weeks and don&rsquo;t ease with rest,</li>
          <li>you struggle to sleep, eat or get through ordinary days,</li>
          <li>you feel hopeless, numb or detached from the people around you,</li>
          <li>you rely on alcohol or other substances to cope,</li>
          <li>work or study feels impossible to face.</li>
        </ul>
        <p>Many workplaces and universities also offer free, confidential counselling.</p>
      </Card>

      <SectionTitle>Someone you trust</SectionTitle>
      <Card className="flex gap-3">
        <Users className="mt-0.5 size-5 shrink-0 text-primary" />
        <p className="text-[0.95rem]">
          Telling a friend, family member or colleague how you&rsquo;re really doing can lighten the load. You could start with: &ldquo;I&rsquo;ve been really worn out lately and could use someone to talk
          to.&rdquo;
        </p>
      </Card>

      <Link to="/toolkit" className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-primary">
        <HeartHandshake className="size-4" /> Open the reset toolkit
      </Link>
    </Page>
  );
}
