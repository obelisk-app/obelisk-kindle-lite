import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import SdkSessionBridge from '@/components/SdkSessionBridge';
import LoginModal from './LoginModal';

const actions = vi.hoisted(() => ({ loginWithNsec: vi.fn() }));
vi.mock('@/lib/nostr-bridge', () => ({ nostrActions: actions, getBridge: () => new Promise(() => {}) }));
vi.mock('@/lib/nostr-pool', () => ({ getNostrPool: vi.fn() }));
vi.mock('@nostr-wot/data', async (importOriginal) => ({ ...await importOriginal<object>(), setPool: vi.fn() }));

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('requires a download and a fresh acknowledgement after each backup attempt', async () => {
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:backup'; }
    static revokeObjectURL() {}
  });
  const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  render(<SdkSessionBridge><LoginModal methods={['generate']} /></SdkSessionBridge>);
  fireEvent.click(await screen.findByText('Create a new account'));
  const check = await screen.findByRole('checkbox');
  const next = screen.getByRole('button', { name: 'Continue' });
  expect(check).toBeDisabled();
  expect(next).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /Download your key file/ }));
  expect(check).toBeEnabled();
  expect(next).toBeDisabled();
  fireEvent.click(check);
  expect(next).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Download again' }));
  expect(download).toHaveBeenCalledTimes(2);
  expect(check).not.toBeChecked();
  expect(next).toBeDisabled();
  expect(actions.loginWithNsec).not.toHaveBeenCalled();
  expect(localStorage.getItem('@nostr-wot/ui:nsec')).toBeNull();
});
