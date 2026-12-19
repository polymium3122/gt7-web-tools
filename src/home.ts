import './styles.css';
import qrCodeUrl from './assets/qr-code.png';
import { legacySettingsTarget } from './ui/navigation.ts';

const target = legacySettingsTarget(location.href);
if (target) location.replace(target);
else {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) throw new Error('Application root is missing');
  app.innerHTML = `
    <header class="masthead"><span class="wordmark">GT7 <span>/</span> WEB TOOLS</span><span class="edition">GRAN TURISMO 7</span></header>
    <main id="home" tabindex="-1">
      <div class="intro"><h1>Gran Turismo 7 Web Tools</h1></div>
      <nav class="home-choices" aria-label="Choose a page">
        <a class="home-choice" href="./settings.html"><h2>Shuffle Race Settings <span aria-hidden="true">→</span></h2><p>Edit your room settings and share your setup with others.</p></a>
        <a class="home-choice" href="./cars.html"><h2>Car List <span aria-hidden="true">→</span></h2><p>Browse manufacturers, search cars, and compare their specifications.</p></a>
        <a class="home-choice" href="./presets.html"><h2>Presets <span aria-hidden="true">→</span></h2><p>Choose a ready-made setup, preview sample cars, and duplicate it to suit your lobby.</p></a>
        <a class="home-choice" href="./saved.html"><h2>Saved Room Configurations <span aria-hidden="true">→</span></h2><p>Open, rename, duplicate, or delete your saved room configurations.</p></a>
      </nav>
      <figure class="home-qr">
        <a href="https://polymium3122.github.io/gt7-web-tools/" aria-label="Open Gran Turismo 7 Web Tools">
          <img src="${qrCodeUrl}" width="1147" height="1147" alt="QR code linking to Gran Turismo 7 Web Tools" />
        </a>
        <figcaption>Scan to open on your phone</figcaption>
      </figure>
    </main>
    <footer><span>An unofficial community tool for Gran Turismo 7.</span><span>Web Tools</span></footer>
  `;
}
// Keep pre-existing settings links working if a fragment is opened on Home.
window.addEventListener('hashchange', () => {
  const destination = legacySettingsTarget(location.href);
  if (destination) location.replace(destination);
});
