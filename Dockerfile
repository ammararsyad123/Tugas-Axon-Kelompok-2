FROM nginx:1.30-alpine

RUN apk upgrade --no-cache \
    && mkdir -p /var/log/axon \
    && touch /var/log/axon/access.jsonl \
    && chown -R 101:101 /var/log/axon
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY versi-saya/web/ /usr/share/nginx/html/

USER 101:101
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
ENTRYPOINT ["nginx", "-g", "daemon off;"]
CMD []
