import type { Metadata } from 'next';
import Image from 'next/image';
import { Check, ScanSearch } from 'lucide-react';
import Header from '@/components/header';
import Footer from '@/components/footer';
import { Button } from '@/components/ui/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import SallieAssistant from '@/components/sallie-assistant';
import CveTrendChart from '@/components/purple-team/cve-trend-chart';
import PortalScreens from '@/components/purple-team/portal-screens';
import EnquiryForm from '@/components/purple-team/enquiry-form';
import {
  CVES_PER_YEAR,
  KEV_ADDED_LAST_YEAR,
  CVES_LAST_30_DAYS,
  CVES_AS_OF,
  SOURCES,
} from '@/components/purple-team/data';

export const metadata: Metadata = {
  title: 'Purple Team | KnowAll AI',
  description:
    'AI agents that attack, defend and fix your software around the clock. Pennie the Pen Tester (red team), Ollie the Operator (blue team) and Poppie the Planner, on GitHub and Azure DevOps.',
};

const steps = [
  {
    image: '/images/purple-team/pennie-attack.jpg',
    alt: 'Pennie, the red robot, picking a glowing red holographic padlock on a server rack',
    title: 'Pennie attacks',
    text: 'With your written authorisation, Pennie probes your apps, APIs and cloud, and checks every new CVE against your code to prove what is really exploitable.',
    accent: 'bg-red-500',
  },
  {
    image: '/images/purple-team/ollie-defend.jpg',
    alt: 'Ollie, the blue robot, raising a glowing hexagonal shield against red shards',
    title: 'Ollie defends',
    text: 'Did Ollie see it? He watches your Microsoft Defender for Cloud and Sentinel around the clock, and every attack he missed becomes a new detection.',
    accent: 'bg-blue-500',
  },
  {
    image: '/images/purple-team/ollie-fix.jpg',
    alt: 'Ollie, the blue robot, sealing a crack in a glowing panel of code',
    title: 'Ollie fixes',
    text: 'He opens a pull request with the fix and a test that proves it. Your developers review and merge, then Pennie attacks again to confirm it holds.',
    accent: 'bg-blue-500',
  },
  {
    image: '/images/purple-team/poppie-report.jpg',
    alt: 'Poppie, the copper robot, holding a tablet projecting a locked blue padlock and a rising chart',
    title: 'Poppie reports',
    text: 'Poppie scopes the work, tracks every finding as a risk, issue or task, and shows your score, time to detect and time to fix each month.',
    accent: 'bg-violet-500',
  },
];

const team = [
  {
    name: 'Pennie the Pen Tester',
    team: 'Red team',
    dot: 'bg-red-500',
    text: 'Attacks like a real adversary, mapped to the OWASP Top 10, the OWASP LLM Top 10 and MITRE ATT&CK.',
  },
  {
    name: 'Ollie the Operator',
    team: 'Blue team',
    dot: 'bg-blue-500',
    text: 'Filters the daily CVE flood down to what affects you using CISA KEV and EPSS, then defends and patches.',
  },
  {
    name: 'Poppie the Planner',
    team: 'Purple lead',
    dot: 'bg-violet-500',
    text: 'Runs the attack, detect and fix loop between them, so red and blue work as one team.',
  },
];

const standards = [
  { name: 'CVE & NVD', text: 'The public register of known vulnerabilities' },
  { name: 'CVSS', text: 'How severe each one is, 0 to 10' },
  { name: 'CISA KEV', text: 'Which ones attackers are exploiting right now' },
  { name: 'EPSS', text: 'How likely one is to be exploited next' },
  { name: 'CWE', text: 'The type of weakness behind each flaw' },
  { name: 'Exploit-DB & GHSA', text: 'Public exploits and open-source advisories' },
  { name: 'OWASP Top 10', text: 'The most critical web-app risks' },
  { name: 'OWASP LLM Top 10', text: 'Prompt injection and other AI-app risks' },
  { name: 'MITRE ATT&CK', text: 'The catalogue of real attacker techniques' },
];

/** What the team plugs into, grouped by job. Names only: no logos or endorsements implied. */
const integrations = [
  {
    group: 'Code and delivery',
    items: [
      { name: 'GitHub', role: 'repos, issues, pull requests, security advisories' },
      { name: 'Azure DevOps', role: 'repos, pipelines, Boards work items' },
      { name: 'Dependabot and Renovate', role: 'routine dependency upgrades' },
      { name: 'CodeRabbit', role: 'AI review on each fix, in repos where you use it' },
    ],
  },
  {
    group: 'Security scanning',
    items: [
      {
        name: 'GitHub Advanced Security',
        role: 'code, secret and dependency scanning, on GitHub or Azure DevOps',
      },
      { name: 'ZAP (Zed Attack Proxy)', role: 'non-destructive web app scans' },
      { name: 'Nuclei', role: 'checks for known CVEs on your public sites' },
    ],
  },
  {
    group: 'Microsoft security',
    items: [
      { name: 'Microsoft Defender for Cloud', role: 'posture, Secure Score, workload alerts' },
      { name: 'Microsoft Sentinel', role: 'detections Ollie adds after each test' },
      { name: 'Azure Lighthouse', role: 'delegated, revocable access to your Azure' },
    ],
  },
  {
    group: 'Identity and access',
    items: [
      {
        name: 'Microsoft Entra ID',
        role: 'your sign-in; agents as named guests or agent identities you can switch off',
      },
    ],
  },
  {
    group: 'AI models',
    items: [
      {
        name: 'Microsoft Foundry',
        role: 'OpenAI and Claude models, optionally in your own Azure tenant',
      },
    ],
  },
  {
    group: 'Time and billing',
    items: [
      {
        name: 'Timmie and Business Central',
        role: 'agents log the real hours they work to your support plan',
      },
    ],
  },
];

const faqs = [
  {
    q: 'Is it legal to attack our systems?',
    a: 'Only with your written permission. Before Pennie tests anything, we agree the targets, timings and rules of engagement with you in writing. Anything outside that scope is never touched.',
  },
  {
    q: 'Do you need access to our code?',
    a: 'Read access lets us match new vulnerabilities to the exact packages you use, and lets Ollie open fix pull requests. You connect GitHub or Azure DevOps yourself and can revoke access at any time.',
  },
  {
    q: 'Will the agents change our code without asking?',
    a: 'No. Every fix arrives as a pull request with a test that proves it. Your developers review and merge it, with an AI review (such as CodeRabbit) alongside where you use one.',
  },
  {
    q: 'Could testing break production?',
    a: 'Destructive tests are off by default. We agree what can run against production and what only runs against a staging copy, and schedule anything risky with you.',
  },
  {
    q: 'We use GitHub. Or Azure DevOps. Or both.',
    a: 'All three work. On Azure DevOps we use GitHub Advanced Security for Azure DevOps; on GitHub, its built-in Dependabot, code scanning and secret scanning.',
  },
  {
    q: 'What do we get each month?',
    a: 'Access to your Purple Team Portal with your security score, every advisory that touches your code and what we did about it, plus a monthly report from Poppie.',
  },
];

const fmt = (n: number) => n.toLocaleString('en-GB');

const asOfLabel = new Date(`${CVES_AS_OF}T00:00:00Z`).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function SourceLink({ source }: { source: { label: string; url: string } }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="underline decoration-gray-600 underline-offset-2 hover:text-violet-300"
    >
      {source.label}
    </a>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-violet-300">
      {children}
    </p>
  );
}

function Quote({ text, by, tint }: { text: string; by: string; tint: string }) {
  return (
    <section className={`px-4 py-20 ${tint}`}>
      <figure className="container mx-auto max-w-4xl text-center">
        <blockquote className="text-3xl font-bold leading-tight md:text-5xl">
          &ldquo;{text}&rdquo;
        </blockquote>
        <figcaption className="mt-6 text-sm uppercase tracking-[0.25em] text-gray-400">
          {by}
        </figcaption>
      </figure>
    </section>
  );
}

export default function PurpleTeamPage() {
  const perDay = Math.round(CVES_LAST_30_DAYS / 30);

  return (
    <main className="flex min-h-screen flex-col bg-gray-950 text-white">
      <Header />

      {/* Full-bleed hero: the team fills the right, the headline sits on the dark left */}
      <section className="relative isolate flex min-h-[560px] items-center overflow-hidden md:min-h-[680px]">
        <Image
          src="/images/purple-team/hero.jpg"
          alt="Pennie the red-team robot, Poppie the copper planner robot and Ollie the blue-team robot"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-[70%_center]"
        />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-r from-gray-950 via-gray-950/80 to-transparent md:via-gray-950/40"
          aria-hidden="true"
        />
        {/* On small screens the team sits behind the headline, so dim it further. */}
        <div className="absolute inset-0 -z-10 bg-gray-950/60 md:hidden" aria-hidden="true" />
        <div
          className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-gray-950 to-transparent"
          aria-hidden="true"
        />
        <div className="container mx-auto max-w-6xl px-4 py-16">
          <div className="max-w-xl">
            <Eyebrow>Continuous security, by AI agents</Eyebrow>
            <h1 className="mb-6 text-5xl font-bold leading-[1.05] md:text-7xl">
              Break it
              <br />
              before{' '}
              <span className="text-red-500 [text-shadow:0_0_22px_rgba(239,68,68,0.5)]">
                they
              </span>{' '}
              do.
            </h1>
            <p className="mb-8 text-xl text-white/90">
              Attackers now use AI to find holes around the clock. So does the KnowAll{' '}
              <span className="font-semibold text-purple-400 [text-shadow:0_0_18px_rgba(168,85,247,0.6)]">
                Purple Team
              </span>
              : Pennie attacks, Ollie defends and fixes, and Poppie runs the loop between them.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button
                asChild
                size="lg"
                className="bg-violet-600 text-white shadow-lg shadow-violet-500/30 hover:bg-violet-700"
              >
                <a href="#enquire">Talk to the Purple Team</a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white bg-transparent text-white hover:bg-white/10"
              >
                <a href="#how-it-works">How it works</a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* The problem, in three numbers */}
      <section className="border-y border-gray-800 bg-gray-900 px-4 py-12">
        <dl className="container mx-auto grid max-w-6xl gap-8 text-center sm:grid-cols-3">
          <div className="flex flex-col-reverse">
            <dt className="mt-2 text-gray-400">new CVEs a day, over the last 30 days</dt>
            <dd className="text-4xl font-bold text-white md:text-5xl">{fmt(perDay)}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="mt-2 text-gray-400">added to CISA&apos;s exploited list last year</dt>
            <dd className="text-4xl font-bold text-white md:text-5xl">
              {fmt(KEV_ADDED_LAST_YEAR)}
            </dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="mt-2 text-gray-400">agents on watch, around the clock</dt>
            <dd className="text-4xl font-bold text-white md:text-5xl">3</dd>
          </div>
        </dl>
        <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-gray-400">
          No person can read every advisory. The skill is knowing which handful affect <em>your</em>{' '}
          code and are being exploited, and fixing those first.
        </p>
        <p className="mx-auto mt-3 max-w-2xl text-center text-xs text-gray-400">
          Sources: <SourceLink source={SOURCES.nvd} /> (CVEs published in the 30 days to {asOfLabel}
          ) and <SourceLink source={SOURCES.kev} /> (entries added in 2025).
        </p>
      </section>

      {/* How it works: big illustrated steps */}
      <section id="how-it-works" className="px-4 py-24">
        <div className="container mx-auto max-w-6xl">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mb-4 max-w-3xl text-4xl font-bold md:text-5xl">
            Attack. Defend. Fix. Report. Repeat.
          </h2>
          <p className="mb-12 max-w-2xl text-lg text-gray-300">
            A loop that never stops, because neither do the attackers.
          </p>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li
                key={s.title}
                className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-900"
              >
                <Image
                  src={s.image}
                  alt={s.alt}
                  width={1024}
                  height={1024}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="aspect-square w-full object-cover"
                />
                <div className="p-6">
                  <h3 className="mb-2 flex items-center gap-3 text-lg font-semibold">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-white ${s.accent}`}
                    >
                      {i + 1}
                    </span>
                    {s.title}
                  </h3>
                  <p className="text-gray-300">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Quote
        text="Most pen tests end with a PDF. Ours end with merged fixes."
        by="Poppie the Planner"
        tint="bg-gradient-to-r from-red-950/40 via-violet-950/60 to-blue-950/40"
      />

      {/* Meet the team: big image beside a checklist */}
      <section id="team" className="px-4 py-24">
        <div className="container mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow>Meet the team</Eyebrow>
            <h2 className="mb-6 text-4xl font-bold md:text-5xl">
              Red attacks. Blue defends. Purple makes them one team.
            </h2>
            <ul className="space-y-6">
              {team.map((a) => (
                <li key={a.name} className="flex gap-4">
                  <span
                    className={`mt-2 h-3 w-3 shrink-0 rounded-full ${a.dot}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      {a.name} <span className="font-normal text-gray-400">· {a.team}</span>
                    </p>
                    <p className="text-gray-300">{a.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-8 flex items-center gap-2 text-gray-300">
              <Check className="h-5 w-5 shrink-0 text-violet-400" aria-hidden="true" />
              Works in your GitHub or Azure DevOps, and every change goes through your existing
              review process.
            </p>
          </div>
          <div className="relative">
            <div
              className="absolute -inset-6 rounded-3xl bg-violet-500/20 blur-3xl"
              aria-hidden="true"
            />
            <Image
              src="/images/purple-team/team.jpg"
              alt="Pennie, Poppie and Ollie side by side, lit red, purple and blue"
              width={1536}
              height={1024}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="relative rounded-2xl border border-violet-500/30 shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Charts */}
      <section id="numbers" className="bg-gray-900 px-4 py-24">
        <div className="container mx-auto max-w-6xl">
          <Eyebrow>The numbers</Eyebrow>
          <h2 className="mb-12 max-w-3xl text-4xl font-bold md:text-5xl">
            A flood of advisories. A handful that matter.
          </h2>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-stretch">
            <GrowthStats />
            <div className="flex flex-col rounded-2xl border border-gray-800 bg-gray-950 p-6">
              <h3 className="text-xl font-semibold">New CVEs published per year</h3>
              <p className="mb-6 text-sm text-gray-400">
                Source: <SourceLink source={SOURCES.nvd} />, counted by publish date via the{' '}
                <SourceLink source={SOURCES.nvdApi} />. *1 January to {asOfLabel}.
              </p>
              <CveTrendChart data={CVES_PER_YEAR} asOf={CVES_AS_OF} />
              <KevCallout />
            </div>
          </div>
        </div>
      </section>

      {/* The portal, screen by screen: the same screens as the presentation */}
      <section id="portal" className="px-4 py-24">
        <div className="container mx-auto max-w-6xl">
          <Eyebrow>Your Purple Team Portal</Eyebrow>
          <h2 className="mb-4 max-w-3xl text-4xl font-bold md:text-5xl">
            What you see, every month.
          </h2>
          <p className="mb-10 max-w-2xl text-lg text-gray-300">
            Your own portal tracks every advisory that touches your code, what the team did about
            it, and your score over time. These are its real screens, shown with example data.
          </p>
          <PortalScreens />
        </div>
      </section>

      <Quote
        text="I break in so nobody else can."
        by="Pennie the Pen Tester"
        tint="bg-gradient-to-r from-red-950/40 via-violet-950/60 to-blue-950/40"
      />

      {/* Standards & platforms */}
      <section className="px-4 py-24">
        <div className="container mx-auto max-w-6xl">
          <Eyebrow>Built on the standards</Eyebrow>
          <h2 className="mb-4 max-w-3xl text-4xl font-bold md:text-5xl">
            Mapped to the registers your auditors already know.
          </h2>
          <p className="mb-12 max-w-2xl text-lg text-gray-300">
            Every finding carries its public references, so your auditors can trace it, whether for
            ISO 27001, Cyber Essentials or your own risk register.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {standards.map((s) => (
              <div
                key={s.name}
                className="flex items-start gap-3 rounded-xl border border-gray-800 bg-gray-900 p-5"
              >
                <ScanSearch
                  className="mt-0.5 h-5 w-5 shrink-0 text-violet-400"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-semibold">{s.name}</h3>
                  <p className="text-sm text-gray-400">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-16">
            <h3 className="mb-2 text-2xl font-bold">Works with what you already run</h3>
            <p className="mb-8 max-w-2xl text-gray-300">
              Nothing new to install: the team works inside your code hosting, security tools and
              Microsoft tenant, and bills as hours on a KnowAll support plan (CISP), new or
              existing.
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="integrations">
              {integrations.map((g) => (
                <div key={g.group} className="rounded-xl border border-gray-800 bg-gray-900 p-5">
                  <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
                    {g.group}
                  </h4>
                  <ul className="space-y-3">
                    {g.items.map((it) => (
                      <li key={it.name}>
                        <p className="font-medium text-white">{it.name}</p>
                        <p className="text-sm text-gray-400">{it.role}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-gray-900 px-4 py-24">
        <div className="container mx-auto max-w-3xl">
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="mb-10 text-4xl font-bold md:text-5xl">Questions</h2>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f) => (
              <AccordionItem key={f.q} value={f.q} className="border-gray-800">
                <AccordionTrigger className="text-left text-lg hover:text-violet-300 hover:no-underline">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-base text-gray-300">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Enquiry */}
      <section id="enquire" className="px-4 py-24">
        <div className="container mx-auto max-w-6xl overflow-hidden rounded-3xl border border-violet-500/30 bg-gradient-to-br from-red-950/30 via-gray-900 to-blue-950/30">
          <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_1.3fr] lg:p-14">
            <div>
              <Eyebrow>Get started</Eyebrow>
              <h2 className="mb-4 text-4xl font-bold">
                See how the Purple Team would work for you
              </h2>
              <p className="mb-6 text-lg text-gray-300">
                Tell us a little about your setup. We&apos;ll come back with a scoped plan: what
                Pennie would test, what Ollie would watch, and what your first month&apos;s report
                would show.
              </p>
              <ul className="space-y-3 text-gray-200">
                {[
                  'GitHub or Azure DevOps',
                  'Nothing is tested without written authorisation',
                  'Every fix goes through your existing review process',
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="h-5 w-5 shrink-0 text-violet-400" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-gray-300">
                Want the full picture first?{' '}
                <a
                  href="/presentations/purple-team.html"
                  className="font-semibold text-white underline decoration-violet-400 underline-offset-4 hover:text-violet-200"
                >
                  View the Purple Team presentation
                </a>
                .
              </p>
              <p className="mt-3 text-gray-300">
                Or just email us at{' '}
                <a
                  href="mailto:hello@knowall.ai?subject=Purple%20Team%20enquiry"
                  className="font-semibold text-white underline decoration-violet-400 underline-offset-4 hover:text-violet-200"
                >
                  hello@knowall.ai
                </a>
                .
              </p>
            </div>
            <div className="rounded-2xl border border-gray-800 bg-gray-950/80 p-6 sm:p-8">
              <EnquiryForm />
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <SallieAssistant dockOnly context="purple-team" />
    </main>
  );
}

/**
 * The needle in the haystack: a year's new CVEs beside the CVEs (from any
 * year) CISA added to its exploited list that year. Different cohorts, so no
 * percentage — just the two numbers side by side.
 */
/**
 * The growth in two numbers, as on the presentation's numbers slide: the latest year against the
 * first, and against the year before it (never against itself once the latest year is complete).
 */
function GrowthStats() {
  const first = CVES_PER_YEAR[0];
  const latest = CVES_PER_YEAR.at(-1);
  const previous = CVES_PER_YEAR.at(-2);
  // Nothing to compare against (too few years, or a zero count) shows no numbers rather than Infinity
  if (!first || !latest || !previous || first.count <= 0 || previous.count <= 0) return null;
  const times = (latest.count / first.count).toFixed(1);
  const growth = Math.round((latest.count / previous.count - 1) * 100);
  const sofar = latest.partial ? ' so far' : '';
  return (
    <div className="flex flex-col justify-center gap-10">
      <div className="border-l-2 border-violet-400 pl-6">
        <p className="text-6xl font-bold text-violet-300">{times}×</p>
        <p className="mt-2 text-lg text-gray-300">
          as many CVEs in {latest.year}
          {sofar} as in all of {first.year}.
        </p>
      </div>
      <div className="border-l-2 border-violet-400 pl-6">
        <p className="text-6xl font-bold text-violet-300">
          {growth >= 0 ? '+' : ''}
          {growth}%
        </p>
        <p className="mt-2 text-lg text-gray-300">
          on all of {previous.year}
          {latest.partial ? `, and ${latest.year} isn’t over.` : '.'}
        </p>
      </div>
      <p className="text-gray-400">
        Nobody can read them all. The team matches each one to your code, so you only hear about the
        handful that touch you.
      </p>
    </div>
  );
}

function KevCallout() {
  const last = CVES_PER_YEAR.filter((d) => !d.partial).at(-1);
  if (!last) return null;
  return (
    <div className="mt-auto grid grid-cols-2 gap-4 border-t border-gray-800 pt-6">
      <div>
        <p className="text-3xl font-bold">{fmt(last.count)}</p>
        <p className="text-sm text-gray-400">new CVEs published in {last.year}</p>
      </div>
      <div>
        <p className="text-3xl font-bold text-red-400">{fmt(KEV_ADDED_LAST_YEAR)}</p>
        <p className="text-sm text-gray-400">
          CVEs CISA confirmed as exploited in the wild in {last.year}. Those are the ones to fix
          first. Source: <SourceLink source={SOURCES.kev} />.
        </p>
      </div>
    </div>
  );
}
