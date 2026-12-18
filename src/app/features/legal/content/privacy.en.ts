import { host, mail, p, route, section, text } from '../legal-document.model';
import type { LegalDocument } from '../legal-document.model';

/** English source. Do not reword. The notice under the date is the only added sentence. */
export const privacyEn: LegalDocument = {
  title: 'Privacy',
  notice: 'Translations are provided for convenience. If there is any inconsistency, the English version prevails.',
  sections: [
    section('intro', null, [
      p(
        text('LiveStrap is a personal, noncommercial project operated by TY Chan, an individual based in Ontario, Canada ("we", "us"). This page says what information LiveStrap handles on '),
        host('https://livestrap.tychan.net'),
        text(' and why. Use of the site is governed by the '),
        route('Terms', '/terms'),
        text('. Questions, and requests about your information, go to '),
        mail('hello@tychan.net'),
        text('.'),
      ),
    ]),
    section('collect', 'What we collect, and why', [
      p(
        text('Account information. You can use LiveStrap as a guest, or sign in with Google or GitHub. A guest account has no name and no email; it is identified by a random identifier stored in browser storage, so the panel can find your guest packages again in that browser. Google or GitHub sign-in gives LiveStrap the email address on that account and the name the provider sends. LiveStrap has no password of its own. We use account information only to operate your account and keep your packages with you.'),
      ),
      p(
        text('Your content. Packages, layers, and the text you write are stored so the panel and the overlay can show them. A member can upload a logo as a PNG or WebP file. We do not use the contents of a package for anything except showing the panel and the overlay you asked for.'),
      ),
      p(
        text('Technical information. Like most websites, our hosting and storage providers process technical information needed to serve and secure the site, such as IP address, browser type, request time, and the page requested. The guest identifier and the sign-in session are stored in browser storage. Your language preference is also stored in browser storage. If you choose not to see the desktop-layout notice again, that choice is stored in browser storage too. We use browser storage only for these purposes. LiveStrap does not show ads, does not run analytics, does not use advertising or tracking cookies, and does not sell personal information.'),
      ),
    ]),
    section('public', 'Public addresses', [
      p(
        text('The overlay address, '),
        host('/o/'),
        text(' followed by a token, is not behind a login. Uploaded logo files sit in a public bucket. Anyone who has an address can view what it points to. Do not put anything in a package or a logo file that you are not willing to have seen by anyone who obtains the address. You are responsible for keeping addresses private and for who you give them to. We are not responsible for what happens after an address leaves your control.'),
      ),
    ]),
    section('processors', 'Other services that handle information', [
      p(
        text('The site is hosted on Cloudflare. Accounts, packages, and uploaded files are stored at Supabase. Information may be processed in Canada and in other countries where those providers operate, and may be subject to the laws of those countries.'),
      ),
      p(
        text('Weather lookups ask Open-Meteo about the place you choose. Member finance graphics ask Tencent for quotes and Frankfurter for exchange rates. Those requests come from your browser, or from the computer running the overlay, so those services see that computer\'s IP address and the request itself. LiveStrap does not send your email or account identifier with them. Quotes and rates are not stored by LiveStrap. We do not control those services, and we are not responsible for what they do with a request.'),
      ),
      p(
        text('Google and GitHub handle sign-in under their own privacy policies. We receive only the account details described above.'),
      ),
    ]),
    section('retention', 'How long information is kept', [
      p(
        text('A guest account unused for 14 days may be deleted, and the packages on it may be deleted with it, without notice. Signed-in account information and packages are kept while the account exists. Technical logs are kept for a limited period for security and abuse prevention, then deleted or anonymised by the provider. When information is deleted from the live service, a backup copy may remain until that backup is replaced.'),
      ),
    ]),
    section('rights', 'Your choices and rights', [
      p(
        text('Sign out from the Account page to end the session in this browser. A guest can give up that guest account on the Account page, which deletes the guest and its packages. Clearing site data ends the guest session, and the guest packages may then be unreachable.'),
      ),
      p(
        text('There is no delete button for a Google or GitHub account. Email '),
        mail('hello@tychan.net'),
        text(' to ask us to delete a Google or GitHub account and the packages stored with it, or to ask what account information we hold about you or to correct it. We may ask you to show that you control the account before we act. We will respond within a reasonable time. Deletion removes the account from the live service, subject to the backup note above. We do not promise to send you a copy of your data first. Rights that privacy law gives you and does not allow you to waive are not removed by this page.'),
      ),
    ]),
    section('security', 'Security', [
      p(
        text('We rely on our providers\' security measures and on keeping the amount of information small. No website can promise perfect security, and the Terms limit our responsibility as described there. If we become aware of a breach affecting account information, we will take the steps privacy law requires, which may include notifying affected users and regulators.'),
      ),
    ]),
    section('children', 'Children', [
      p(
        text('LiveStrap is not directed at children. If you are not old enough to form a binding contract where you live, use it only with a parent or guardian\'s agreement, as the Terms say.'),
      ),
    ]),
    section('changes', 'Changes', [
      p(
        text('We may update this page by posting a new version here. The date above changes when we do. For a material change in how account information is used, we will also give notice in the panel or by email to signed-in accounts before it takes effect, where we reasonably can.'),
      ),
      p(
        text('Limits on our responsibility are in the '),
        route('Terms', '/terms'),
        text('.'),
      ),
    ]),
  ],
};
