# Stage 1: Build the Vite application
#
# Both base images are pinned by version and digest, so a rebuild of the same
# commit gets the same image; Dependabot proposes the updates. The Node major
# version here matches .node-version, which verify.yml checks.
FROM node:26.14.0-alpine3.24@sha256:0b8e30cad39525bc7475b098af04fae90f37a981945a51bc129288087ec9129f AS build

ARG COMMIT_SHA
ARG GITHUB_SHA
ENV COMMIT_SHA=${COMMIT_SHA:-$GITHUB_SHA}

WORKDIR /app/frontend

# The whole frontend, so every workspace's package.json is here for the
# install and a new workspace needs no line of its own. Copying the
# package.json files first would let the install's layer outlive a change to
# the code, but no build keeps this stage's layers: the workflows start
# empty, and Cloud Build's --cache-from pulls only the final nginx image.
COPY frontend/ ./

# Install dependencies with Yarn 4 through Corepack, which Node 26 no longer
# bundles, then build the games and the site. Each download is tried three
# times, as the network fails now and then: Corepack, the Yarn it fetches on
# its first call, and the packages.
RUN retry() { for attempt in 1 2 3; do "$@" && return; [ "$attempt" = 3 ] && return 1; echo "$1 failed; trying again in 15 s." >&2; sleep 15; done; } \
  && retry npm install -g corepack@0.36.0 && corepack enable \
  && retry yarn --version && retry yarn install --immutable
RUN yarn build

# Stage 2: Serve the application using Nginx
FROM nginx:1.31.10-alpine3.24@sha256:7fc0fb4af7bf006aeb31aea88069976060f8f0a0a86b667126742cc17f4e31ae

# Copy the build output to Nginx's default public directory
COPY --from=build /app/frontend/site/dist /usr/share/nginx/html

# Copy our custom Nginx template that uses the PORT environment variable, and
# the header snippets it includes.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/ /etc/nginx/snippets/

# Generate runtime config (e.g. GA_AG_MEASUREMENT_ID) into env.js at container
# startup. The nginx image runs every /docker-entrypoint.d/*.sh before starting;
# chmod is required because git on Windows does not preserve the exec bit.
COPY docker-entrypoint.d/40-generate-env-config.sh /docker-entrypoint.d/40-generate-env-config.sh
RUN chmod +x /docker-entrypoint.d/40-generate-env-config.sh

# The official Nginx image automatically substitutes $PORT in
# /etc/nginx/templates/default.conf.template and outputs to
# /etc/nginx/conf.d/default.conf on startup.
EXPOSE 8080
