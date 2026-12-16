# My Studio redesign

This update refreshes both the public portfolio and the admin workspace while retaining the existing static-site structure, data model, and Supabase integration.

## What's improved

### Public website
- Clearer visual hierarchy, calmer colour palette, more consistent typography, spacing, cards, buttons, and section rhythm.
- Responsive navigation with an accessible mobile menu and Escape-key close behaviour.
- Active navigation state as visitors move through the page.
- Improved portfolio and download card hover states.
- Better small-screen layouts for services, work, downloads, and footer.
- Skip-to-content link, focus-visible styles, reduced-motion support, and updated page metadata.
- Safer handling of unavailable or unsafe download URLs, and download count tracking without suppressing repeat downloads.

### Admin workspace
- Retains the redesigned sidebar-based workspace, compact dashboard, section-based editing, and responsive layout.
- Keeps the existing local draft, import/export, preview, and optional cloud publishing workflow.

## Before publishing
1. `config.js` is prefilled with the MyStudio project URL and the publishable key you supplied. The publishable key is intended for browser use; never add a Supabase secret/service-role key to this folder.
2. Confirm the contact email, WhatsApp URL, Facebook URL, portfolio images, and downloadable file URLs in `data.js` or through the admin panel.
3. Before testing admin publishing and uploads, run `setup.sql` and `setup-downloads.sql` in the Supabase SQL Editor after replacing the `you@example.com` placeholders with your admin login email. Then test login, editing, draft preview, publishing, and downloads.
4. Publish the contents of this folder to the same hosting location as your current site.

## Notes
- The supplied Supabase project URL and publishable key are configured in `config.js`. No secret/service-role key is included.
- The project remains a static HTML/CSS/JavaScript site.
- The redesign does not invent portfolio images, client names, contact information, or backend records.
