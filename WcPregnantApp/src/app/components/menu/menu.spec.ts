import { TestBed } from '@angular/core/testing';
import { SettingsService } from '../../services/settings.service';
import { MenuComponent } from './menu';

describe('MenuComponent', () => {
  let component: MenuComponent;

  /** Spy des paramètres : la préférence est mémorisée en mémoire, pas dans localStorage. */
  const settingsSpy: { isDeveloperMode: boolean; setDeveloperMode: (value: boolean) => void } = {
    isDeveloperMode: false,
    setDeveloperMode(value: boolean) {
      this.isDeveloperMode = value;
    }
  };

  beforeEach(() => {
    settingsSpy.isDeveloperMode = false;

    TestBed.configureTestingModule({
      providers: [{ provide: SettingsService, useValue: settingsSpy }]
    });

    component = new MenuComponent(TestBed.inject(SettingsService));
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should hide the settings panel by default', () => {
    expect(component.settingsOpen).toBe(false);

    component.openSettings();
    expect(component.settingsOpen).toBe(true);

    component.closeSettings();
    expect(component.settingsOpen).toBe(false);
  });

  it('should toggle the settings panel from the menu button', () => {
    component.toggleSettings();
    expect(component.settingsOpen).toBe(true);

    component.toggleSettings();
    expect(component.settingsOpen).toBe(false);
  });

  it('should expose the developer mode stored in the settings', () => {
    expect(component.developerMode).toBe(false);

    component.toggleDeveloperMode();

    expect(component.developerMode).toBe(true);
    expect(settingsSpy.isDeveloperMode).toBe(true);
  });

  it('should ask the shell to close the session on logout', () => {
    let emitted = 0;
    component.logout.subscribe(() => emitted++);

    component.onLogout();

    expect(emitted).toBe(1);
  });
});