import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { VIP_PRICE } from '../lib/vipInfo'

/**
 * The privacy policy and the terms, at /privacy and /terms.
 *
 * Google's consent screen links to both before it will let the app sign in
 * anyone outside the test list, so they have to be public, on this domain,
 * and say what the app really keeps. Everything listed here maps to a table
 * or bucket in supabase/migrations, or to src/lib/analytics.ts.
 */

const UPDATED = 'January 1, 2027'
const CONTACT = '2006tuankhang@gmail.com'

function Privacy() {
  return (
    <>
      <p>
        Arena.vie is an interview practice site. This page says what we collect when you use it, why, and what you can
        do about it.
      </p>

      <h3>What we collect</h3>
      <ul>
        <li>
          <strong>Your account.</strong> Your email address. If you sign in with Google, GitHub or LinkedIn, we also
          receive the name, email and profile picture that provider shares. You can set a display name and pick or
          upload an avatar; an uploaded avatar is stored at a public link so others in a room can see it.
        </li>
        <li>
          <strong>Your practice.</strong> Which problems you have solved or attempted, the code you submit and your
          saved drafts, so your progress follows you between devices.
        </li>
        <li>
          <strong>Interview rooms.</strong> The room's settings and problems, chat messages, notes, code and a timeline
          of events, so the host can review the session later. A guest who joins with a room code gets an anonymous
          session with no email.
        </li>
        <li>
          <strong>The waitlist.</strong> Your email, if you join it.
        </li>
        <li>
          <strong>Usage.</strong> When analytics is switched on, page views and a few product events (for example,
          that a problem was opened). We do not record clicks, keystrokes, form contents or sessions.
        </li>
      </ul>

      <h3>What we do not collect</h3>
      <ul>
        <li>
          Camera and microphone in interview rooms go between the participants' browsers. We do not record or store
          them.
        </li>
        <li>We do not sell your data, and we do not use it for advertising.</li>
      </ul>

      <h3>AI features</h3>
      <ul>
        <li>
          <strong>The assistant on our server.</strong> Your question and the files you share with it go to the company
          whose model answers. We keep the time, the cost and the size of each call, and not what was in it.
        </li>
        <li>
          <strong>Your own key.</strong> The key stays in your browser, and questions go straight to the provider you
          chose.
        </li>
        <li>
          <strong>A model on your computer.</strong> Questions and answers do not leave it. A model that runs in the
          browser is downloaded from Hugging Face once.
        </li>
        <li>
          <strong>Your own agent.</strong> What it reads and writes in a round passes through our server and Supabase
          on the way to your browser. Neither keeps it. The company behind your agent has its own rules for what it sees.
        </li>
        <li>
          <strong>Arena.vie in a chat app.</strong> Our server gets the tool calls the app makes, such as which pull
          request you were shown and what you decided. We do not store them and do not learn who you are.
        </li>
        <li>
          <strong>The desktop app.</strong> An agent it starts is your own copy, on your own account, and reaches the
          round without our server. The app asks GitHub whether there is a newer version, and so does the page that
          offers it, so GitHub sees your IP address.
        </li>
      </ul>

      <h3>Google user data</h3>
      <p>
        When you sign in with Google we ask only for your basic profile: name, email address and profile picture. We
        use it only to create and identify your Arena.vie account and to show your name and picture in the app. We do
        not use it for anything else, and we do not share or transfer it except to the services that run the app
        (listed below). Our use of information received from Google APIs follows the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>

      <h3>Where it is kept</h3>
      <p>
        Accounts, progress, rooms and avatars are stored with Supabase. The site is hosted on Vercel. Analytics, when
        on, goes to PostHog. VIP payments are handled by Stripe, which keeps your card details; we only keep the email,
        amount and date of the payment. Your browser also keeps a local copy of your progress so the app works without an account.
      </p>

      <h3>Keeping and deleting your data</h3>
      <p>
        We keep your data while your account exists. To delete your account and everything tied to it, email{' '}
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a> from the address on the account and we will remove it within 30
        days. You can delete interview rooms you host from your room history at any time.
      </p>

      <h3>Children</h3>
      <p>Arena.vie is not meant for children under 13, and we do not knowingly collect their data.</p>

      <h3>Changes</h3>
      <p>If this policy changes, we will update this page and the date at the top.</p>

      <h3>Contact</h3>
      <p>
        Questions: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>
    </>
  )
}

function Terms() {
  return (
    <>
      <p>By using Arena.vie you agree to these terms. If you do not agree, please do not use the site.</p>

      <h3>The service</h3>
      <p>
        Arena.vie lets you practice interview problems in your browser and run mock interviews with other people. It
        is provided as is, and features may change or stop at any time.
      </p>

      <h3>Your account</h3>
      <p>
        Keep your sign in details safe; you are responsible for what happens on your account. Give us an email you can
        be reached at.
      </p>

      <h3>VIP</h3>
      <p>
        Some problems and features need VIP. VIP is a one time payment of {VIP_PRICE}, processed by Stripe, and it
        belongs to the account that paid. An admin can also grant it. Questions about a payment go to the contact
        below.
      </p>

      <h3>Acceptable use</h3>
      <ul>
        <li>Do not attack, overload or try to break into the site or other people's accounts.</li>
        <li>Do not scrape or bulk copy the problem library.</li>
        <li>Do not use interview rooms to harass anyone or to share content you have no right to share.</li>
      </ul>

      <h3>Your content</h3>
      <p>
        You own the code and notes you write. You give us permission to store and show them to you, and to the other
        people in a room you share them in, so the app can work.
      </p>

      <h3>Our content</h3>
      <p>
        The problems, tests, write ups and design of Arena.vie are ours. Company names identify where similar rounds
        have been reported; they do not mean those companies endorse or are connected with Arena.vie.
      </p>

      <h3>No warranty</h3>
      <p>
        We work to keep Arena.vie running and correct, but we do not promise it will be error free, always available,
        or that it will get you a job. To the extent the law allows, we are not liable for indirect or consequential
        losses from using it.
      </p>

      <h3>Ending</h3>
      <p>
        You can stop using Arena.vie at any time and ask us to delete your account. We may suspend accounts that break
        these terms.
      </p>

      <h3>Changes and contact</h3>
      <p>
        If these terms change, we will update this page and the date at the top. Questions:{' '}
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>
    </>
  )
}

export function LegalPage({ doc }: { doc: 'privacy' | 'terms' }) {
  const privacy = doc === 'privacy'
  return (
    <div className="mx-auto max-w-[760px] px-4 pb-24">
      <PageHeader title={privacy ? 'Privacy policy' : 'Terms of service'} />
      <article className="card animate-fade-up p-5 sm:p-8">
        <p className="text-[12.5px] font-semibold text-muted">Last updated {UPDATED}</p>
        <div className="prose-problem mt-3 [&_a]:font-semibold [&_a]:text-brand [&_a:hover]:underline">
          {privacy ? <Privacy /> : <Terms />}
        </div>
        <p className="mt-8 border-t border-line pt-4 text-[13px] text-muted">
          See also the{' '}
          <Link to={privacy ? '/terms' : '/privacy'} className="font-semibold text-brand hover:underline">
            {privacy ? 'terms of service' : 'privacy policy'}
          </Link>
          .
        </p>
      </article>
    </div>
  )
}
