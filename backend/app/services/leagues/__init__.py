"""League fixtures, results and standings from public providers.

Each adapter turns one provider's payload into the shapes built in `common`.
`registry` decides which adapter serves which league. Adapters never invent
scores, dates or missing events.
"""
