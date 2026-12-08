# 2FLY Dispatch

The separate staff shipment tracker at `https://2flydispatch.netlify.app`.
Netlify connects this repository to that site. The older `2flyshipment` site was
manually deployed; both frontends use the same Worker, records, photos, and staff keys.
This restores the staff-key frontend that was actually deployed, replacing the
older direct-Supabase source previously stored in this repository.

## Connected workflow

1. Sign in using the existing Dispatch email and staff access key.
2. Choose **Add parcel**, search the Numbers order number or customer, and select it.
3. Upload parcel proof. The customer and order number are filled from Numbers.
4. Open the same shipment later to add waybill photos and optional tracking.
5. View those same photos in the original Numbers order's details.

**Orders with missing items** uses the same order selector and keeps its own
follow-up history. A Numbers order has one primary Dispatch shipment log;
additional parcels and photos are appended to that log. Existing manual logs
with the exact order reference can be explicitly linked without losing proof.

The connection uses the Numbers order UUID, not the customer name. Photo uploads
do not change the Numbers payment, stock, preparing notebook, or fulfillment state.

## Deployment

This is a static site. Netlify publishes the repository root; no build command.
`config.js` contains only the public Worker URL. The Worker source and both
Supabase migrations live in `gshoesshe-tech/2FLY-NEW-/dispatch-worker` and
`supabase/migrations`, respectively.

Deploy the updated Worker and both frontends, then sign in to Numbers as owner
or admin and click **Connect Dispatch** on Orders. This registers a narrow
server-to-server order lookup credential; no staff credentials are changed.
Do not paste Supabase service keys or staff keys into frontend files.

The existing resources are reused: Worker `twofly-dispatch-photos`,
D1 `2fly-dispatch-db`, private R2 `2fly-dispatch-photos`.

## Photos and outages

Photos are compressed in the browser before upload (target 250 KB, maximum
600 KB, maximum dimension 1800 px). The original and later waybill photos remain
separate objects. Numbers reads the same private objects with its existing login;
it does not store another photo copy.

During a Numbers outage, previously fetched order snapshots remain searchable
with a visible saved-copy warning. New or edited orders that have not been
fetched still require Numbers to be available. Existing Dispatch logins and
shipment records remain in D1.

The Worker currently preserves `CLEANUP_ENABLED=false`. Retention cleanup must
be enabled separately after production verification; deploying this frontend
does not activate automatic deletion.
