/*
Copyright (c) 2026 Vincent Hiribarren

Permission is granted to redistribute this file in its original,
unmodified form, provided that this copyright notice is preserved.

All other rights are reserved.
*/

/**
 * ============================================================================
 * FEATURE: Detail Panels (Drawer)
 * A button with data-detail="some-id" opens the hidden block that has this id.
 * ============================================================================
 */
(function initDetailPanels() {
    const detailOverlay = document.getElementById('detail-overlay');
    const detailDrawer = document.getElementById('detail-drawer');
    const detailContent = document.getElementById('detail-content');
    const closeBtn = document.getElementById('close-drawer-btn');

    if (!detailOverlay || !detailDrawer || !detailContent || !closeBtn) return;

    // Everything behind the drawer, made unreachable while it is open
    const background = document.querySelectorAll('body > header, body > main');

    let activeButton = null;
    let cleanupTimeout = null;

    document.querySelectorAll('.detail-btn').forEach(button => {
        button.addEventListener('click', () => openDrawer(button));
    });

    closeBtn.addEventListener('click', closeDrawer);
    detailOverlay.addEventListener('click', closeDrawer);

    // Prevent parent scrolling via the overlay
    const preventScroll = (e) => e.preventDefault();
    const stopPropagation = (e) => e.stopPropagation();

    detailOverlay.addEventListener('wheel', preventScroll, { passive: false });
    detailOverlay.addEventListener('touchmove', preventScroll, { passive: false });

    // Allow scrolling inside the drawer, but stop propagation so overlay doesn't prevent it
    detailDrawer.addEventListener('wheel', stopPropagation, { passive: false });
    detailDrawer.addEventListener('touchmove', stopPropagation, { passive: false });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDrawer();
    });

    function openDrawer(button) {
        const detailBlock = document.getElementById(button.dataset.detail);
        if (!detailBlock) return;

        // A previous drawer may still be closing: keep it from clearing the new content
        clearTimeout(cleanupTimeout);
        activeButton = button;

        // Prevent body scrolling
        document.body.classList.add('is-overlay-active');

        // Capture current view offset to position the drawer statically (especially for iframe embeds)
        const headerOffset = getComputedStyle(document.documentElement).getPropertyValue('--header-offset').trim();
        const topPos = (headerOffset && headerOffset !== '0px') ? headerOffset : `${window.scrollY}px`;
        document.documentElement.style.setProperty('--drawer-static-top', topPos);

        // Clone the content, without its id to avoid duplicates in the DOM
        const clonedContent = detailBlock.cloneNode(true);
        clonedContent.classList.remove('u-hidden');
        clonedContent.removeAttribute('id');
        detailContent.replaceChildren(clonedContent);
        detailContent.scrollTop = 0;

        const title = clonedContent.querySelector('h2');
        detailDrawer.setAttribute('aria-label', title ? title.textContent : button.textContent);

        // Show overlay and drawer
        detailOverlay.classList.add('is-open');
        detailDrawer.classList.add('is-open');

        background.forEach(el => { el.inert = true; });
        detailDrawer.focus({ preventScroll: true });
    }

    function closeDrawer() {
        if (!activeButton) return;

        // Hide overlay and drawer
        detailOverlay.classList.remove('is-open');
        detailDrawer.classList.remove('is-open');

        // Restore body scrolling
        document.body.classList.remove('is-overlay-active');

        // Give the focus back to the button that opened the drawer
        background.forEach(el => { el.inert = false; });
        activeButton.focus({ preventScroll: true });
        activeButton = null;

        // Clear content after transition finishes
        cleanupTimeout = setTimeout(() => detailContent.replaceChildren(), 400); // Wait for CSS transition (0.4s)
    }
})();

/**
 * ============================================================================
 * FEATURE: Print Document
 * Handles the logic for the print button.
 * ============================================================================
 */
(function initPrintDocument() {
    const printDocBtn = document.getElementById('print-doc-btn');
    if (printDocBtn) {
        const triggerPrint = () => {
            if (typeof window.print === 'function') {
                window.print();
            } else {
                alert('Printing is not supported on your device. Use the browser\'s share/print feature.');
            }
        };

        printDocBtn.addEventListener('click', triggerPrint);
        // Some mobile browsers may not fire "click" reliably for buttons,
        // so also listen for touchend to ensure the action runs.
        printDocBtn.addEventListener('touchend', triggerPrint);
    }
})();

/**
 * ============================================================================
 * FEATURE: Share Document
 * Handles the logic to share the CV natively or fallback to copy clipboard.
 * ============================================================================
 */
(function initShareDocument() {
    const shareDocBtn = document.getElementById('share-doc-btn');
    if (shareDocBtn) {
        const triggerShare = async () => {
            const shareData = {
                title: document.title,
                url: window.location.href,
            };
            if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
                try {
                    await navigator.share(shareData);
                } catch (e) {
                    // User cancelled or share failed — silently ignore
                }
            } else {
                // Fallback: copy URL to clipboard
                try {
                    await navigator.clipboard.writeText(window.location.href);
                    const label = shareDocBtn.querySelector('.action-btn__text');
                    const original = label ? label.textContent : null;
                    if (label) label.textContent = 'Copied!';
                    shareDocBtn.disabled = true;
                    setTimeout(() => {
                        if (label && original) label.textContent = original;
                        shareDocBtn.disabled = false;
                    }, 2000);
                } catch (e) {
                    alert('Copy this URL to share: ' + window.location.href);
                }
            }
        };
        shareDocBtn.addEventListener('click', triggerShare);
    }
})();

/**
 * ============================================================================
 * FEATURE: Section Navigation Dropdown
 * Handles smooth scrolling from the section selector.
 * ============================================================================
 */
(function initSectionNavigation() {
    const sectionNav = document.getElementById('section-nav');
    if (sectionNav) {
        sectionNav.addEventListener('change', (e) => {
            const targetId = e.target.value;
            if (targetId) {
                const targetElement = document.querySelector(targetId);
                if (targetElement) {
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                    // Reset select so "Jump to..." is visible again
                    e.target.value = "";
                }
            }
        });
    }
})();

/**
 * ============================================================================
 * FEATURE: Contact Info Decoder
 * De-obfuscates contact info. Listens for custom event 'cv:decode-contacts'.
 * ============================================================================
 */
(function initContactDecoder() {
    function decodeContacts(container = document) {
        const key = 'VG';
        const contacts = container.querySelectorAll('.js-contact');

        contacts.forEach(el => {
            const obfuscated = el.getAttribute('data-o');
            const type = el.getAttribute('data-t');
            if (!obfuscated) return;

            // Decode: B64 -> Reverse -> XOR
            try {
                const binary = atob(obfuscated);
                const reversed = binary.split('').reverse().join('');
                const decoded = reversed.split('').map((char, i) =>
                    String.fromCharCode(char.charCodeAt(0) ^ key.charCodeAt(i % key.length))
                ).join('');

                const link = document.createElement('a');
                link.href = (type === 'm' ? 'mailto:' : 'tel:') + decoded;
                link.textContent = decoded;
                el.replaceWith(link);
            } catch (e) {
                console.error('Failed to decode contact info', e);
            }
        });
    }

    // Initial call on page load
    decodeContacts();

    // Allow other components to trigger decoding
    document.addEventListener('cv:decode-contacts', (e) => {
        decodeContacts(e.detail?.container || document);
    });
})();

/**
 * ============================================================================
 * FEATURE: Web Components
 * Initializes custom HTML elements globally.
 * ============================================================================
 */
(function initWebComponents() {
    class CVPage extends HTMLElement {
        connectedCallback() {
            const template = document.getElementById('page-template');
            if (!template) return;

            if (!this.shadowRoot) {
                const shadowRoot = this.attachShadow({ mode: 'open' });
                shadowRoot.appendChild(template.content.cloneNode(true));
            }

            document.dispatchEvent(new CustomEvent('cv:decode-contacts', {
                detail: { container: this.shadowRoot || this }
            }));

            const allPages = document.querySelectorAll('cv-page');
            const index = Array.from(allPages).indexOf(this) + 1;
            const total = allPages.length || 4;
            const numberContainer = this.shadowRoot.querySelector('.page-footer__number');
            if (numberContainer) {
                numberContainer.textContent = `Page ${index} / ${total}`;
            }

        }
    }

    if (!customElements.get('cv-page')) {
        customElements.define('cv-page', CVPage);
    }
})();

/**
 * ============================================================================
 * FEATURE: iFrame Integration
 * Reports page height to parent window and syncs header position when embedded.
 * ============================================================================
 */
(function initIFrameIntegration() {
    // Skip entirely when not embedded
    if (window.parent === window) return;

    let resizerObserver = null;

    // --- 1. Height Reporting ---
    function reportHeight() {
        // Disconnect observer temporarily to prevent infinite loops from style changes
        if (resizerObserver) resizerObserver.disconnect();

        const oldBodyMin = document.body.style.minHeight;
        const oldHtmlMin = document.documentElement.style.minHeight;

        // Force elements to shrink to fit their content
        document.body.style.setProperty('min-height', '0px', 'important');
        document.documentElement.style.setProperty('min-height', '0px', 'important');

        const height = document.body.offsetHeight;

        document.body.style.minHeight = oldBodyMin;
        document.documentElement.style.minHeight = oldHtmlMin;

        window.parent.postMessage({ type: 'cv-height', height: height }, '*');

        // Re-observe
        if (resizerObserver) {
            resizerObserver.observe(document.body, {
                attributes: true,
                childList: true,
                subtree: true
            });
        }
    }

    // Report height on load and whenever the content might change
    window.addEventListener('load', reportHeight);
    window.addEventListener('resize', reportHeight);

    // MutationObserver to watch for content changes (like zoomed sections)
    resizerObserver = new MutationObserver(reportHeight);
    resizerObserver.observe(document.body, {
        attributes: true,
        childList: true,
        subtree: true
    });

    // --- 2. Header Synchronization ---
    let revealTimeout = null;
    window.addEventListener('message', (e) => {
        if (e.data.type === 'cv-offset' && typeof e.data.offset === 'number') {
            if (!document.body.classList.contains('is-dynamic-iframe')) {
                document.body.classList.add('is-dynamic-iframe');

                // Track actual visible height in parent
                try {
                    const obs = new IntersectionObserver(entries => {
                        const rect = entries[0].intersectionRect;
                        if (rect && rect.height > 0) {
                            document.documentElement.style.setProperty('--vh-parent', `${rect.height}px`);
                        }
                    });
                    obs.observe(document.documentElement);
                } catch (err) { }
            }

            const header = document.querySelector('header');
            if (header) {
                header.classList.add('is-scrolling');
            }

            // Debounce reveal
            if (revealTimeout) clearTimeout(revealTimeout);

            requestAnimationFrame(() => {
                document.documentElement.style.setProperty('--header-offset', `${e.data.offset}px`);
            });

            revealTimeout = setTimeout(() => {
                if (header) {
                    header.classList.remove('is-scrolling');
                }
            }, 1200);
        }
    });
})();