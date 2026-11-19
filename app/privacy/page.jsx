import LegalPage from '@/components/LegalPage'

export const metadata = {
  title: 'Privacy Policy',
  description: 'How StreamLink collects, uses and protects your personal data.',
}

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="19 November 2026">
      <p>
        StreamLink (streamia.co and the StreamLink apps for iOS and Android) is operated by StreamX Media Group Ltd
        (&ldquo;StreamLink&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). This policy explains what personal data we process when you use
        StreamLink, why, and the choices you have. Questions: <a href="mailto:support@streamia.co">support@streamia.co</a>.
      </p>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li><b>Account data</b> — email address, password (stored only as a one-way hash), account type (creator, influencer, agency or brand) and sign-in sessions.</li>
          <li><b>Profile data</b> — the name, handle, photo, cover image, bio, location, country, language, content categories, platform links and stream schedule you choose to add.</li>
          <li><b>Content and activity</b> — posts, images, comments, likes, reposts, follows, connections, direct messages, company pages and updates, job listings and applications, offers, and reviews.</li>
          <li><b>Profile views</b> — when signed-in members view a profile we record who viewed it and when (members can choose to browse anonymously in settings).</li>
          <li><b>Purchases</b> — your plan, subscription status, amounts and invoice or transaction references. Card details are handled by our payment processors and never reach our servers.</li>
          <li><b>Device data (apps)</b> — a push-notification token for your device, if you allow notifications.</li>
          <li><b>Technical data</b> — IP address and basic request logs our servers keep for security and troubleshooting.</li>
        </ul>
      </section>

      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To run the service: your profile, feed, messaging, networking, jobs, offers and notifications.</li>
          <li>To process payments and manage subscriptions and paid listings.</li>
          <li>To keep StreamLink safe: preventing abuse and spam, enforcing our <a href="/terms">Terms</a>, and securing accounts.</li>
          <li>To send service emails (for example password resets and email verification).</li>
        </ul>
        <p className="mt-2">We do not sell your personal data, and we do not use advertising or third-party analytics trackers.</p>
      </section>

      <section>
        <h2>What other members see</h2>
        <p>
          Your profile, posts, schedule, company pages and reviews are visible to other members, and public profiles
          (streamia.co/u/your-handle) can be viewed without an account. Direct messages are visible only to the people in
          the conversation. Offers are visible only to the brand that sent them and the creator who received them.
        </p>
      </section>

      <section>
        <h2>Service providers</h2>
        <p>We share data only with providers that help us run StreamLink, under contracts that limit their use of it:</p>
        <ul>
          <li><b>Stripe</b> — card payments on the website.</li>
          <li><b>Apple, Google and RevenueCat</b> — in-app purchases in the mobile apps.</li>
          <li><b>Expo</b> — delivery of push notifications to your device.</li>
          <li><b>Cloudflare</b> — network security and content delivery.</li>
          <li><b>Our email provider</b> — delivery of service emails.</li>
          <li><b>Our hosting provider</b> — the servers and storage that hold your data.</li>
        </ul>
        <p className="mt-2">We may also disclose data when the law requires it or to protect the rights and safety of our members.</p>
      </section>

      <section>
        <h2>Retention</h2>
        <p>
          We keep your data while your account is open. When you delete your account (Settings → Account) your profile and
          content are deleted. We may keep payment records for as long as tax and accounting law requires.
        </p>
      </section>

      <section>
        <h2>Your rights</h2>
        <p>
          Depending on where you live you may have the right to access, correct, export or delete your personal data, and to
          object to or restrict certain processing. You can edit your profile and delete your account in the app at any time;
          for anything else email <a href="mailto:support@streamia.co">support@streamia.co</a>. You can also complain to your
          local data protection authority.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>The website uses only the cookies needed to keep you signed in. We don&rsquo;t use advertising or tracking cookies.</p>
      </section>

      <section>
        <h2>Children</h2>
        <p>StreamLink is not intended for children under 16, and we do not knowingly collect their data.</p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>If we change this policy we will update the date above and, for significant changes, let you know in the app or by email.</p>
      </section>
    </LegalPage>
  )
}
