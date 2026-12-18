import { host, mail, p, route, section, text } from '../legal-document.model';
import type { LegalDocument } from '../legal-document.model';

/** English source. Do not reword. The notice under the date is the only added sentence. */
export const termsEn: LegalDocument = {
  title: 'Terms',
  notice: 'Translations are provided for convenience. If there is any inconsistency, the English version prevails.',
  sections: [
    section('intro', null, [
      p(
        text('LiveStrap is a free, personal, noncommercial project operated by TY Chan, an individual based in Ontario, Canada ("we", "us"). These terms cover '),
        host('https://livestrap.tychan.net'),
        text(', including the landing page, the panel, and the overlay. The '),
        route('Privacy', '/privacy'),
        text(' page is part of these terms. Questions go to '),
        mail('hello@tychan.net'),
        text('.'),
      ),
      p(
        text('By continuing as a guest, signing in or creating an account, uploading a file, or otherwise using LiveStrap, you agree to these terms. If you do not agree, do not use the site.'),
      ),
    ]),
    section('who', 'Who may use it', [
      p(
        text('You may use LiveStrap only if you can form a binding contract where you live, or if a parent or guardian who can form one agrees for you and is responsible for your use.'),
      ),
      p(
        text('You may use LiveStrap for your own streams, broadcasts, classes, and productions, including channels that earn revenue. You may not resell LiveStrap, rent it out, white-label it, or present it as a service you operate. If a station, school, client, employer, platform, or viewer has a claim about your output, that claim is against you, not against us. We are not their vendor, insurer, employer, agent, or broadcast facility, and nothing in these terms makes us one.'),
      ),
    ]),
    section('what', 'What LiveStrap is, and is not', [
      p(
        text('LiveStrap is a tool for building on-screen graphics. It is not a weather service, a market-data vendor, a news service, a law firm, or professional advice of any kind. Nothing on the site creates a duty of care, a fiduciary duty, a partnership, a joint venture, or an agency relationship.'),
      ),
      p(
        text('Weather, quotes, clocks, names, exchange rates, and any other data shown can be wrong, late, stale, incomplete, or missing. Do not rely on them for a broadcast or for any decision, financial or otherwise. A preview in the panel is not a promise that the overlay will match it, or that any browser or OBS will display it correctly.'),
      ),
      p(
        text('We do not promise that LiveStrap will stay online, that a package will be saved, that a defect will be fixed, that support will be provided, or that the service will meet the needs of any production.'),
      ),
    ]),
    section('content', 'Your content and your responsibility', [
      p(
        text('You, not LiveStrap, decide what goes on an overlay. You are solely responsible for the words, names, logos, images, and other material you enter or upload, for having every right needed to use them, and for every consequence of putting them on screen or giving an address to someone else.'),
      ),
      p(
        text('You keep ownership of your content. You grant us a non-exclusive, royalty-free licence to store, copy, transmit, and display your content only as needed to operate LiveStrap for you, including showing it in the panel and on your overlay. That licence ends when the content is deleted, except for copies in backups until those backups are replaced, and except that anyone who already obtained an overlay or file address may still hold a copy outside our control.'),
      ),
      p(
        text('You are responsible for your overlay address, your uploaded files, your sign-in session, your browser, your computer, your network, and your OBS setup. Check the output yourself before anyone else sees it. If you cannot accept a failure, do not use LiveStrap for that show, that client, or that decision.'),
      ),
      p(
        text('The overlay address is not behind a login. Uploaded logo files sit in a public bucket. Anyone who has an address can open it. Keeping those addresses private is your responsibility. We are not responsible for what happens after an address leaves your control, including a leak, a log, a guess, a backup, a screenshot, or a person you trusted.'),
      ),
      p(
        text('A guest account unused for 14 days, and the packages on it, may be deleted as described on the Privacy page, without notice. We have no duty to warn you, export your work, or restore it.'),
      ),
    ]),
    section('forbidden', 'What you must not do', [
      p(
        text('Do not use LiveStrap to break the law, infringe someone\'s rights, harass or defame anyone, send malware, probe, attack, overload, or disrupt the service, scrape it in a way that burdens it, or pretend that the service or its output is ours or endorsed by us.'),
      ),
      p(
        text('We may refuse, remove, suspend, or close any account, package, file, or overlay at any time, for any reason or no reason, with no notice and no liability. We have no duty to monitor what you put on screen, and no duty to remove it, although we may do so.'),
      ),
      p(
        text('If you believe content on LiveStrap infringes your copyright or other rights, email '),
        mail('hello@tychan.net'),
        text(' with enough detail to identify the content and your right. We may remove content and close accounts of repeat infringers, at our discretion. Sending a notice does not create a duty to act by any deadline.'),
      ),
    ]),
    section('others', 'Other services', [
      p(
        text('Sign-in uses Google or GitHub. The site is hosted on Cloudflare. Accounts, packages, and files are stored at Supabase. Weather uses Open-Meteo. Finance graphics ask Tencent and Frankfurter. The overlay runs in whatever browser or OBS you point at it. A Google account and a GitHub account are separate LiveStrap accounts. Packages and access do not transfer or merge between them.'),
      ),
      p(
        text('We do not control those services, networks, or programs. We are not responsible for their failure, change, delay, outage, pricing, terms, or for what they do with a request. A failure of any of them is a failure we do not owe you for.'),
      ),
    ]),
    section('warranty', 'No warranty', [
      p(
        text('LiveStrap is free and is provided "as is" and "as available". To the fullest extent permitted by law, we disclaim every warranty, express, implied, or statutory, including warranties of accuracy, completeness, timeliness, reliability, availability, security, merchantability, fitness for a particular purpose, title, quiet enjoyment, and non-infringement.'),
      ),
      p(
        text('We do not warrant that the service will be uninterrupted, timely, secure, or error-free, that data will not be lost, or that any output is fit to put on air.'),
      ),
    ]),
    section('risk', 'You accept the risk', [
      p(
        text('You use LiveStrap at your sole risk. You accept the risk of a missed cue, a wrong number, a wrong name, a clock that is off, a graphic that fails during a show, a deleted account, a lost package, an address someone else opens, and any decision made from what was on screen.'),
      ),
    ]),
    section('liability', 'Limit of liability', [
      p(
        text('To the fullest extent permitted by law, TY Chan will not be liable for any claim arising out of LiveStrap or these terms, whether the claim is in contract, tort (including negligence), statute, or any other theory, and whether or not we knew the loss could happen.'),
      ),
      p(
        text('That includes any direct, indirect, incidental, special, consequential, exemplary, or punitive damages, and any loss of profits, revenue, data, goodwill, airtime, sponsorship, reputation, or broadcast. It includes claims connected to a viewer, station, platform, employer, client, school, guest, or rights holder. It includes failures caused by a host, network, supplier, power cut, attack, law, or anything else outside our control.'),
      ),
      p(
        text('To the fullest extent permitted by law, you release TY Chan from those claims, including claims you do not know or suspect when you agree.'),
      ),
      p(
        text('To the fullest extent permitted by law, our total liability for all claims arising out of LiveStrap is limited to the amount you paid us to use it during the twelve months before the claim. LiveStrap is free, so that amount is zero. Your only remedy is to stop using the site.'),
      ),
      p(
        text('Some places do not allow a limit this broad. In those places the limit applies to the fullest extent the law allows. Nothing in these terms limits liability that the law does not allow us to limit, including liability for fraud, wilful misconduct, or death or personal injury caused by negligence where the law forbids excluding it, and nothing removes rights that consumer or privacy law gives you and does not allow you to waive.'),
      ),
    ]),
    section('indemnity', 'Claims from your use', [
      p(
        text('You agree to indemnify and hold harmless TY Chan from any claim, loss, damage, and reasonable cost (including reasonable legal fees) arising out of your content, your overlay, your uploaded files, your overlay address, your broadcast, a person you let use your account, your breach of these terms, or your use of LiveStrap.'),
      ),
      p(
        text('We will tell you about a claim that this section covers. You will cooperate in the defence. We may control the defence of a claim that is only against us. You will not settle a claim that admits fault by us, or that imposes a duty on us, without our written agreement.'),
      ),
    ]),
    section('timing', 'Time to bring a claim, and one claim at a time', [
      p(
        text('To the fullest extent permitted by law, any claim arising out of LiveStrap must be brought within one year after it arose. After that, the claim is barred.'),
      ),
      p(
        text('To the fullest extent permitted by law, you bring a claim only for yourself. You waive any right to bring or join a class, collective, or representative action.'),
      ),
    ]),
    section('stop', 'We can change or stop the service', [
      p(
        text('We may change, suspend, or discontinue LiveStrap, or refuse or close an account, at any time, with no notice and no liability. We have no obligation to keep, export, or return your packages, files, or addresses.'),
      ),
    ]),
    section('duties', 'No other duty', [
      p(
        text('The only duties we have are the ones written in these terms. No one else may enforce them. If you send a suggestion or a correction, we may use it with no duty to pay you or to credit you.'),
      ),
    ]),
    section('law', 'Governing law and where disputes are heard', [
      p(
        text('These terms are governed by the laws of Ontario and the federal laws of Canada that apply in Ontario, without regard to conflict-of-laws rules. To the fullest extent permitted by law, disputes arising out of LiveStrap or these terms will be heard only in the courts located in Ontario, Canada, and you consent to their jurisdiction. If consumer law where you live gives you a right to bring a claim there that cannot be waived, that right is not removed.'),
      ),
    ]),
    section('instrument', 'These terms', [
      p(
        text('We may update this page by posting a new version here. The date above changes when we do. For a material change, such as introducing a charge or changing how account data is used, we will also give notice in the panel or by email to signed-in accounts before it takes effect, where we reasonably can. If you keep using LiveStrap after a change takes effect, you accept the new terms. If you do not accept them, stop using the site.'),
      ),
      p(
        text('These terms, including the Privacy page, are the entire agreement between you and TY Chan about your use of the hosted site. They replace any earlier talk or writing about that use. The PolyForm Noncommercial 1.0.0 licence covers the LiveStrap source code. It does not grant any right to the hosted service beyond these terms.'),
      ),
      p(
        text('You may not assign these terms. We may assign them in connection with transferring the project. A delay in enforcing a term is not a waiver. If a court holds one part unenforceable, the rest stays in effect, and that part applies as far as the law still allows. Headings are for reading only.'),
      ),
      p(
        text('If these terms are shown in another language, the English text controls. Rules that a law says we cannot contract out of still apply. Every other limit in these terms applies.'),
      ),
    ]),
  ],
};
