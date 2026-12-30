import type { ThemeChoice } from '../state/store';

interface VersionPayload {
  version?: string;
  buildDate?: string;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export class SettingsModalController {
  private readonly backdrop: HTMLElement;
  private readonly dialog: HTMLElement;
  private readonly closeBtn: HTMLButtonElement;
  private readonly themeButtons: HTMLButtonElement[];
  private readonly checkUpdateBtn: HTMLButtonElement;
  private readonly updateStatusEl: HTMLElement;
  private readonly versionEl: HTMLElement;
  private readonly buildDateEl: HTMLElement;
  private readonly onThemeChange: (theme: ThemeChoice) => void;
  private readonly appVersion: string;
  private triggerEl: HTMLElement | null = null;
  private savedScrollY = 0;

  constructor(options: {
    backdrop: HTMLElement;
    dialog: HTMLElement;
    closeBtn: HTMLButtonElement;
    checkUpdateBtn: HTMLButtonElement;
    updateStatusEl: HTMLElement;
    versionEl: HTMLElement;
    buildDateEl: HTMLElement;
    appVersion: string;
    onThemeChange: (theme: ThemeChoice) => void;
  }) {
    this.backdrop = options.backdrop;
    this.dialog = options.dialog;
    this.closeBtn = options.closeBtn;
    this.checkUpdateBtn = options.checkUpdateBtn;
    this.updateStatusEl = options.updateStatusEl;
    this.versionEl = options.versionEl;
    this.buildDateEl = options.buildDateEl;
    this.appVersion = options.appVersion;
    this.onThemeChange = options.onThemeChange;
    this.themeButtons = Array.from(
      this.dialog.querySelectorAll<HTMLButtonElement>('[data-theme-choice]'),
    );

    this.versionEl.textContent = `v${this.appVersion}`;
    this.bindEvents();
  }

  private bindEvents(): void {
    this.closeBtn.addEventListener('click', () => this.close());
    this.backdrop.addEventListener('click', (ev) => {
      if (ev.target === this.backdrop) this.close();
    });

    for (const btn of this.themeButtons) {
      btn.addEventListener('click', () => {
        const choice = btn.dataset.themeChoice;
        if (choice === 'dark' || choice === 'light' || choice === 'system') {
          this.setActiveThemeChoice(choice);
          this.onThemeChange(choice);
        }
      });
    }

    this.checkUpdateBtn.addEventListener('click', () => {
      void this.checkForUpdates();
    });

    document.addEventListener('keydown', (ev) => {
      if (this.backdrop.hidden) return;
      if (ev.key === 'Escape') {
        ev.preventDefault();
        this.close();
        return;
      }
      if (ev.key === 'Tab') {
        this.trapFocus(ev);
      }
    });

    this.backdrop.addEventListener(
      'touchmove',
      (ev) => {
        const target = ev.target as Node | null;
        const body = this.dialog.querySelector('.dialog-body');
        if (body && target && !body.contains(target)) {
          ev.preventDefault();
        }
      },
      { passive: false },
    );
  }

  private trapFocus(ev: KeyboardEvent): void {
    const focusables = Array.from(
      this.dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (ev.shiftKey && (active === first || !this.dialog.contains(active))) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && (active === last || !this.dialog.contains(active))) {
      ev.preventDefault();
      first.focus();
    }
  }

  setActiveThemeChoice(choice: ThemeChoice): void {
    for (const btn of this.themeButtons) {
      btn.setAttribute('aria-checked', btn.dataset.themeChoice === choice ? 'true' : 'false');
    }
  }

  open(trigger: HTMLElement | null): void {
    this.triggerEl = trigger;
    this.savedScrollY = window.scrollY;
    document.body.style.top = `-${this.savedScrollY}px`;
    document.body.classList.add('scroll-locked');
    this.backdrop.hidden = false;
    this.closeBtn.focus();
  }

  close(): void {
    this.backdrop.hidden = true;
    document.body.classList.remove('scroll-locked');
    document.body.style.top = '';
    window.scrollTo(0, this.savedScrollY);
    if (this.triggerEl) {
      this.triggerEl.focus();
      this.triggerEl = null;
    }
  }

  private async checkForUpdates(): Promise<void> {
    this.updateStatusEl.textContent = 'Prüfe auf neue Version …';
    try {
      const res = await fetch('./version.json', { cache: 'no-store' });
      if (!res.ok) {
        this.updateStatusEl.textContent = 'Update-Prüfung fehlgeschlagen.';
        return;
      }
      const data = (await res.json()) as VersionPayload;
      if (typeof data.buildDate === 'string') {
        this.buildDateEl.textContent = data.buildDate;
      }
      if (typeof data.version === 'string' && data.version !== this.appVersion) {
        this.updateStatusEl.textContent = `Neue Version v${data.version} verfügbar. Bitte Seite neu laden.`;
      } else {
        this.updateStatusEl.textContent = `Du nutzt die aktuelle Version (v${this.appVersion}).`;
      }
    } catch {
      this.updateStatusEl.textContent = 'Offline – Update-Prüfung aktuell nicht möglich.';
    }
  }
}
