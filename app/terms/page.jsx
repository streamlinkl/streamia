import LegalPage from '@/components/LegalPage'

export const metadata = {
  title: 'Terms of Use',
  description: 'The terms that apply when you use StreamLink.',
}

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use" updated="19 November 2026">
      <p>
        These terms apply to your use of StreamLink (streamia.co and the StreamLink apps), operated by StreamX Media Group Ltd.
        By creating an account or using StreamLink you agree to them. If you do not agree, please do not use the service.
      </p>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>You must be at least 16 years old and give accurate information when you sign up.</li>
          <li>You are responsible for activity on your account and for keeping your password secure.</li>
          <li>Brand accounts must be created by someone authorised to act for that brand.</li>
        </ul>
      </section>

      <section>
        <h2>Your content</h2>
        <p>
          You keep ownership of what you post. You give StreamLink a worldwide, non-exclusive, royalty-free licence to host,
          display and distribute your content within the service so we can operate it. You confirm you have the rights to
          everything you post.
        </p>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>post unlawful, hateful, harassing, sexually explicit or misleading content, or impersonate others;</li>
          <li>send spam or unsolicited bulk messages or offers;</li>
          <li>scrape, reverse engineer, overload or interfere with the service;</li>
          <li>use StreamLink to defraud other members or to evade payment between parties.</li>
        </ul>
        <p className="mt-2">We may remove content or suspend accounts that break these rules.</p>
      </section>

      <section>
        <h2>Deals between members</h2>
        <p>
          Job listings and offers connect brands with creators. Any agreement that follows — deliverables, payment, timing — is
          between the brand and the creator. StreamLink is not a party to those agreements, does not hold or transfer deal
          payments, and is not responsible for whether either side performs.
        </p>
      </section>

      <section>
        <h2>Subscriptions and paid listings</h2>
        <ul>
          <li>Paid plans renew automatically at the end of each billing period until cancelled. You can cancel at any time; access continues until the end of the period you paid for.</li>
          <li>Purchases on the website are billed by Stripe and managed in Settings → Billing.</li>
          <li>Purchases in the iOS or Android app are billed by Apple or Google, managed in your App Store or Google Play account settings, and subject to their terms, including the Apple Media Services Terms and Conditions and the Licensed Application End User License Agreement.</li>
          <li>Paid job listings stay live for the period you bought. Refunds are handled under applicable consumer law and, for in-app purchases, the store&rsquo;s refund policy.</li>
        </ul>
      </section>

      <section>
        <h2>Ending your account</h2>
        <p>
          You can delete your account at any time in Settings. We may suspend or close accounts that violate these terms or
          the law. Sections that by their nature should survive termination will survive.
        </p>
      </section>

      <section>
        <h2>Disclaimers and liability</h2>
        <p>
          StreamLink is provided &ldquo;as is&rdquo;. To the extent the law allows, we are not liable for indirect or consequential
          losses, or for content or conduct of other members. Nothing in these terms limits liability that cannot be limited by law.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We may update these terms; we will change the date above and tell you about significant changes. Questions:
          <a href="mailto:support@streamia.co"> support@streamia.co</a>. See also our <a href="/privacy">Privacy Policy</a>.
        </p>
      </section>
    </LegalPage>
  )
}
