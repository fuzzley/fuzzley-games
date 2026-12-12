#!/bin/sh
# Regenerates the frontend's runtime config from container environment variables.
#
# The nginx image runs every /docker-entrypoint.d/*.sh (alphabetically) before
# starting nginx, so this overwrites the checked-in placeholder env.js with the
# real values supplied at deploy time.
set -eu

# Succeeds when the whole of its argument, newlines included, matches
# ^G-[A-Za-z0-9-]+$: a value with one good line among others fails.
is_measurement_id() {
    case $1 in
        G- | G-*[!A-Za-z0-9-]*) return 1 ;;
        G-*) return 0 ;;
        *) return 1 ;;
    esac
}

# env.js runs as a script on every page, so a value that isn't a measurement
# ID stays out of it, and the site is served with analytics off rather than
# not at all.
ga_id=${GA_AG_MEASUREMENT_ID:-}
if [ -n "$ga_id" ] && ! is_measurement_id "$ga_id"; then
    echo "40-generate-env-config.sh: GA_AG_MEASUREMENT_ID isn't a measurement ID such as G-XXXXXXXXXX, so it is left out" >&2
    ga_id=""
fi

cat > /usr/share/nginx/html/env.js <<EOF
window.__ENV = { GA_ID: "${ga_id}" };
EOF

if [ -n "$ga_id" ]; then
    echo "40-generate-env-config.sh: env.js written, GA_ID configured"
else
    echo "40-generate-env-config.sh: env.js written, GA_ID not set (analytics disabled)"
fi
