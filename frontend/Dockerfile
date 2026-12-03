# [추가 12/02 · 이우진] 화면(React) 시연용 이미지: npm run build 결과(dist)를 nginx 로 서비스
# frontend/.env 의 VITE_ 값(약관 버전 등)은 빌드할 때 화면 코드에 들어감 → .env 를 바꾸면 이미지 다시 빌드
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html
EXPOSE 80
