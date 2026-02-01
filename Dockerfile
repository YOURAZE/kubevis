# Build stage
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/golang:1.21-alpine AS build
#FROM golang:1.21-alpine AS build
WORKDIR /src
ARG GOPROXY=https://goproxy.cn,https://proxy.golang.com.cn,direct
ARG GOSUMDB=sum.golang.google.cn
ENV GOPROXY=${GOPROXY} \
    GOSUMDB=${GOSUMDB}
RUN apk add --no-cache git
COPY go.mod .
COPY go.sum .
RUN go mod download
COPY . .
RUN test -s go.sum || go mod download
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o /out/kubevis ./xuqiu/cmd/kubevis

# Runtime stage
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/gcr.io/distroless/static:nonroot
#FROM gcr.io/distroless/static:nonroot
WORKDIR /app
COPY --from=build /out/kubevis /app/kubevis
COPY web /app/web
USER nonroot:nonroot
EXPOSE 8080
ENV KUBEVIS_ADDR=:8080 \
    KUBEVIS_STATIC_DIR=/app/web
ENTRYPOINT ["/app/kubevis"]
