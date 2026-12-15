# Live preview presentation contract

This rule applies to the live NSP and kiosk preview of every Eduvize application.
The selected NSP segment supplies its physical width and height. Browser-window
coordinates do not determine the application layout.

Changing only `segment_orientation`, `segment_style`, `segment_block`, their
legacy aliases (`orientation`, `style`, `block`), `kiosk_layout`, `kiosk_header`,
`interaction`, or `paging` changes **presentation**, not the content identity.
The preview keeps the same document, loaded data and verified theme. It updates
the URL, applies the new physical geometry and interaction mode, then redraws
before revealing the new layout. It must not show a new loading state or repeat
a content request for this change. A change to the school profile, data source,
content filters, output ID or other content settings invalidates the identity
and starts a new load.

The shared NSP picker owns iframe reuse. Apps use
`EduvizePreviewApplyContext(url)` from `output-modes.js` where possible.
Apps with a draft bridge (News and Weather) or their own preview context
(Calendar, Wisdom and School systems) must apply the same identity rule and
update their presentation without refetching content. Their handlers must
reject a changed content identity so the picker can reload safely.

When a preview changes from a narrow segment that is display-only to a wide
interactive segment, the loaded data stays in memory. Pagination controls and
card layout are recalculated from the new segment geometry. Published outputs
retain their published presentation and do not read administrator draft state.
