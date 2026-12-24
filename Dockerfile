FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY . .
RUN npm run build && node scripts/check-site.mjs && node scripts/apache.mjs > /app/site.conf

FROM httpd:2.4 AS runtime
COPY --from=build /app/dist/ /usr/local/apache2/htdocs/
COPY --from=build /app/site.conf /usr/local/apache2/conf/extra/site.conf
RUN echo "Include conf/extra/site.conf" >> conf/httpd.conf && httpd -t
EXPOSE 80
