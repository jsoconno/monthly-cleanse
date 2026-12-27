.PHONY: run build test
run: node_modules/.installed
	npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
node_modules/.installed: package-lock.json package.json
	npm ci
	touch $@
build: node_modules/.installed
	npm run build
test: node_modules/.installed
	npm test
