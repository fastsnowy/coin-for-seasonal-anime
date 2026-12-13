[package]
name = "mahiru"
edition = "v0.13.3"
version = "0.1.0"

[dependencies]
ael = { path = ".gen/ael" }
packs = { path = ".gen/packs" }

[ael]
packs = ["security"]
ignore = ["eslint.config.mjs", "postcss.config.mjs"]
