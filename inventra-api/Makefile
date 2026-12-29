.DEFAULT_GOAL := help
.PHONY: help format lint lint-check test check

help:
	@echo "make format      Format Python files and imports"
	@echo "make lint-check  Check formatting, imports, and lint"
	@echo "make test        Run API tests"
	@echo "make check       Run lint-check and tests"

format:
	uv run black .
	uv run isort .

lint: format

lint-check:
	uv run black --check .
	uv run isort --check-only .
	uv run flake8 .

test:
	uv run pytest -q

check: lint-check test
