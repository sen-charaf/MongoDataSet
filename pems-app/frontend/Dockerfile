FROM nginx:alpine

# Copy the HTML app
COPY index.html /usr/share/nginx/html/index.html

# Nginx config — serve static files, allow CORS
RUN printf 'server {\n\
    listen 80;\n\
    root /usr/share/nginx/html;\n\
    index index.html;\n\
\n\
    location / {\n\
        try_files $uri /index.html;\n\
        add_header Access-Control-Allow-Origin *;\n\
    }\n\
}\n' > /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
