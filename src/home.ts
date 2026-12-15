import './styles.css';
import { legacySettingsTarget } from './ui/navigation.ts';

const target = legacySettingsTarget(location.href);
if (target) location.replace(target);
else {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) throw new Error('Application root is missing');
  app.innerHTML = `
    <header class="masthead"><span class="wordmark">GT7 <span>/</span> LOBBY COMPANION</span><span class="edition">GRAN TURISMO 7</span></header>
    <main id="home" tabindex="-1">
      <div class="intro"><p class="eyebrow">READY FOR THE NEXT RACE</p><h1>Your next drive.<br><span>Your way.</span></h1><p class="lede">Prepare a Shuffle Race lobby, explore the car catalog, or start from a preset.</p></div>
      <nav class="home-choices" aria-label="Choose a page">
        <a class="home-choice" href="./settings.html"><span class="eyebrow">SET UP YOUR LOBBY</span><h2>Shuffle Race Settings <span aria-hidden="true">→</span></h2><p>Edit your room settings and share your setup with others.</p></a>
        <a class="home-choice" href="./cars.html"><span class="eyebrow">FIND YOUR NEXT CAR</span><h2>Car List <span aria-hidden="true">→</span></h2><p>Browse manufacturers, search cars, and compare their specifications.</p></a>
        <a class="home-choice" href="./presets.html"><span class="eyebrow">PICK YOUR NEXT RACE</span><h2>Presets <span aria-hidden="true">→</span></h2><p>Choose a ready-made setup, preview sample cars, and duplicate it to suit your lobby.</p></a>
        <a class="home-choice" href="./saved.html"><span class="eyebrow">YOUR PERSONAL LIBRARY</span><h2>Saved Room Configurations <span aria-hidden="true">→</span></h2><p>Open, rename, duplicate, or delete your saved room configurations.</p></a>
      </nav>
    </main>
    <footer><span>An unofficial community tool for Gran Turismo 7.</span><span>Lobby Companion</span></footer>
  `;
}
// Keep pre-existing settings links working if a fragment is opened on Home.
window.addEventListener('hashchange', () => {
  const destination = legacySettingsTarget(location.href);
  if (destination) location.replace(destination);
});
