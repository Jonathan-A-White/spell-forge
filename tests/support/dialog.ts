// A stand-in for the modal <dialog> jsdom lacks (jsdom 28 has no showModal): showModal and show set `open`, close clears it and fires `close`.
// `cancel(dialog)` is what Escape or the phone's Back does: a cancelable `cancel` event, then, unless it was prevented, the dialog closes.
// Install it in beforeEach and put the old methods back in afterEach (what installDialog returns).

type Methods = Pick<HTMLDialogElement, 'show' | 'showModal' | 'close'>;

export function installDialog(): () => void {
  const proto = HTMLDialogElement.prototype as Partial<Methods> & HTMLDialogElement;
  const before: Partial<Methods> = { show: proto.show, showModal: proto.showModal, close: proto.close };
  proto.show = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  proto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  proto.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
  return () => {
    for (const name of ['show', 'showModal', 'close'] as const) {
      if (before[name]) proto[name] = before[name] as never;
      else delete (proto as Partial<Methods>)[name];
    }
  };
}

/** The browser's close request (Escape, the phone's Back): `cancel`, then the dialog closes unless that was prevented. Returns whether it closed. */
export function cancel(dialog: HTMLDialogElement): boolean {
  const event = new Event('cancel', { cancelable: true });
  dialog.dispatchEvent(event);
  if (event.defaultPrevented) return false;
  dialog.close();
  return true;
}
