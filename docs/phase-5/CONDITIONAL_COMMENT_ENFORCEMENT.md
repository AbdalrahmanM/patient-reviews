# Conditional Comment Enforcement

The immutable version policy is authoritative: any configured rating `<= 3` requires its designated same-version free-text answer. The normalized answer must have at least four Unicode words and 20 characters and no more than 1000 characters. Ratings 4 and 5 do not trigger the policy. Values are read from persisted policy data, not controllers.
