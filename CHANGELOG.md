# [1.32.0](https://github.com/mittwald/cli/compare/v1.31.4...v1.32.0) (2026-12-19)


### Features

* add `database mysql copy` command ([#2320](https://github.com/mittwald/cli/issues/2320)) ([cf8f76f](https://github.com/mittwald/cli/commit/cf8f76f282821d42a22a648e12c54cb712e7957d)), closes [#2317](https://github.com/mittwald/cli/issues/2317)
* **app:** support staging workflows for app installations ([#2313](https://github.com/mittwald/cli/issues/2313)) ([7434308](https://github.com/mittwald/cli/commit/74343080cedd7105da2bf7d24dcd3d3bcf657a05)), closes [#2311](https://github.com/mittwald/cli/issues/2311) [#1970](https://github.com/mittwald/cli/issues/1970) [#2311](https://github.com/mittwald/cli/issues/2311)
* **backup:** add `backup update` command to change description and expiration ([#2319](https://github.com/mittwald/cli/issues/2319)) ([37a570f](https://github.com/mittwald/cli/commit/37a570fb5e711fa0188093ebdff71e026b8cecb4)), closes [#2316](https://github.com/mittwald/cli/issues/2316)
* support automatic app updates (`mw app auto-update`) ([#2323](https://github.com/mittwald/cli/issues/2323)) ([e5b59cf](https://github.com/mittwald/cli/commit/e5b59cfce9f30c21e5a936d835d3d574bcb70c40)), closes [#2270](https://github.com/mittwald/cli/issues/2270)

## [1.31.4](https://github.com/mittwald/cli/compare/v1.31.3...v1.31.4) (2026-12-18)


### Bug Fixes

* **deps:** replace deprecated axios-retry with retry-axios ([#2272](https://github.com/mittwald/cli/issues/2272)) ([6c2704f](https://github.com/mittwald/cli/commit/6c2704f6f76ac9a25be178220a3bb539aeaf31d8))

## [1.31.3](https://github.com/mittwald/cli/compare/v1.31.2...v1.31.3) (2026-12-17)


### Bug Fixes

* **app:** break the import cycle between app commands and installers ([#2302](https://github.com/mittwald/cli/issues/2302)) ([b920f84](https://github.com/mittwald/cli/commit/b920f84d5032beae5a8d9d257f7ce15776de683c))
* **container:** fetch logs through the API client so --token is honoured ([#2303](https://github.com/mittwald/cli/issues/2303)) ([5f44061](https://github.com/mittwald/cli/commit/5f4406191761225fd4bac172d3117c4c4eed8982)), closes [#2299](https://github.com/mittwald/cli/issues/2299)

## [1.31.2](https://github.com/mittwald/cli/compare/v1.31.1...v1.31.2) (2026-12-04)


### Bug Fixes

* **container:** refuse to replace an existing container in `container run` ([#2273](https://github.com/mittwald/cli/issues/2273)) ([ae86d06](https://github.com/mittwald/cli/commit/ae86d06b8fa654f6f00347c6646efaae43b35e56))
* **login:** show a login hint when the API token is invalid ([#2271](https://github.com/mittwald/cli/issues/2271)) ([78a6f32](https://github.com/mittwald/cli/commit/78a6f324e3890a0421b16118d317ce2b3464f7a4)), closes [#2244](https://github.com/mittwald/cli/issues/2244)

## [1.31.1](https://github.com/mittwald/cli/compare/v1.31.0...v1.31.1) (2026-12-03)


### Bug Fixes

* **plugins:** adjust plugin prefix to "cli-plugin-" ([#2268](https://github.com/mittwald/cli/issues/2268)) ([76b3f88](https://github.com/mittwald/cli/commit/76b3f88932efa8f3a891a019bb3a571685567451))

# [1.31.0](https://github.com/mittwald/cli/compare/v1.30.0...v1.31.0) (2026-12-03)


### Bug Fixes

* update yarn.lock after merging [#2249](https://github.com/mittwald/cli/issues/2249) ([#2265](https://github.com/mittwald/cli/issues/2265)) ([004714c](https://github.com/mittwald/cli/commit/004714cfde94b390998fbe03f0a4267a003177df))


### Features

* support oclif plugins and expose a public API for them ([#2249](https://github.com/mittwald/cli/issues/2249)) ([fb62782](https://github.com/mittwald/cli/commit/fb627829d377573d9c306dee5f4fc7b5aab1d2c3))

# [1.30.0](https://github.com/mittwald/cli/compare/v1.29.2...v1.30.0) (2026-11-24)


### Features

* **experimental-deploy:** allow skipping or fully overriding the domain ([#2247](https://github.com/mittwald/cli/issues/2247)) ([920233a](https://github.com/mittwald/cli/commit/920233ae43c336dd3c86b9853bbeaff990eca3a9))

## [1.29.2](https://github.com/mittwald/cli/compare/v1.29.1...v1.29.2) (2026-11-04)


### Bug Fixes

* **project:** report usage of the project volume in filesystem usage ([#2210](https://github.com/mittwald/cli/issues/2210)) ([f00772b](https://github.com/mittwald/cli/commit/f00772bbc45aaeaa52e3f65ff7ad3a64941b14e1)), closes [#2195](https://github.com/mittwald/cli/issues/2195)

## [1.29.1](https://github.com/mittwald/cli/compare/v1.29.0...v1.29.1) (2026-11-03)


### Bug Fixes

* **docker:** run tini as init so docker stop terminates the cli ([#2191](https://github.com/mittwald/cli/issues/2191)) ([48cb930](https://github.com/mittwald/cli/commit/48cb930bc3adc387d923884c3888dcee117d09ff)), closes [#2190](https://github.com/mittwald/cli/issues/2190)

# [1.29.0](https://github.com/mittwald/cli/compare/v1.28.1...v1.29.0) (2026-11-02)


### Bug Fixes

* **container:** pass --ssh-identity-file to scp in container cp ([#2187](https://github.com/mittwald/cli/issues/2187)) ([e1f5ce9](https://github.com/mittwald/cli/commit/e1f5ce9841c33935f7e4f1627959abb3b87a5db8)), closes [#2186](https://github.com/mittwald/cli/issues/2186) [#2183](https://github.com/mittwald/cli/issues/2183)


### Features

* **docker:** run as the host user via MW_UID/MW_GID ([#2189](https://github.com/mittwald/cli/issues/2189)) ([4e2fcb7](https://github.com/mittwald/cli/commit/4e2fcb7066d16e29c97ca5792f5187104145eb67)), closes [#2188](https://github.com/mittwald/cli/issues/2188)
* **docker:** support ssh-based commands in the docker image ([#2183](https://github.com/mittwald/cli/issues/2183)) ([59059fa](https://github.com/mittwald/cli/commit/59059fa8210c75352b2d843f00a76c5f9c25be09)), closes [#2182](https://github.com/mittwald/cli/issues/2182) [#2187](https://github.com/mittwald/cli/issues/2187)

## [1.28.1](https://github.com/mittwald/cli/compare/v1.28.0...v1.28.1) (2026-10-31)


### Bug Fixes

* **experimental-deploy:** make experimental deploy stack-aware ([#2162](https://github.com/mittwald/cli/issues/2162)) ([deee5cb](https://github.com/mittwald/cli/commit/deee5cb114e531c7e1038b74c65f7b579a9b813b)), closes [mittwald/container-deploy#22](https://github.com/mittwald/container-deploy/issues/22) [mittwald/container-deploy#26](https://github.com/mittwald/container-deploy/issues/26) [#2173](https://github.com/mittwald/cli/issues/2173)

# [1.28.0](https://github.com/mittwald/cli/compare/v1.27.1...v1.28.0) (2026-10-27)


### Features

* **database:** add database redis delete command ([#2171](https://github.com/mittwald/cli/issues/2171)) ([6895f4a](https://github.com/mittwald/cli/commit/6895f4a44923826c0b77ea26c33900a6476c876a)), closes [#2170](https://github.com/mittwald/cli/issues/2170)

## [1.27.1](https://github.com/mittwald/cli/compare/v1.27.0...v1.27.1) (2026-10-22)


### Bug Fixes

* **backups:** finish backup downloads via pipeline ([#2167](https://github.com/mittwald/cli/issues/2167)) ([0115085](https://github.com/mittwald/cli/commit/0115085993e58e77180172ec4796a52127c57d15))

# [1.27.0](https://github.com/mittwald/cli/compare/v1.26.0...v1.27.0) (2026-10-20)


### Features

* **domain:** add virtualhost verify for a domain's TXT record ([#2164](https://github.com/mittwald/cli/issues/2164)) ([683edf6](https://github.com/mittwald/cli/commit/683edf619a6d6886dde7aae47e82ffae1ffa4cb0))

# [1.26.0](https://github.com/mittwald/cli/compare/v1.25.0...v1.26.0) (2026-10-08)


### Bug Fixes

* **deps:** pin @yarnpkg/core to 4.9.1 for npm installs ([#2154](https://github.com/mittwald/cli/issues/2154)) ([3b31935](https://github.com/mittwald/cli/commit/3b319353fe703aa6be79b34d791922575279a446))


### Features

* **stack:** require an explicit stack ID instead of guessing one ([#2146](https://github.com/mittwald/cli/issues/2146)) ([18433d2](https://github.com/mittwald/cli/commit/18433d2aa00b0134e092f354674620d8d5363fef))


### BREAKING CHANGES

* **stack:** and will result in a major release.

## Motivation

Projects no longer get a default stack, and existing default stacks can
now be deleted. The CLI used to rely on the default stack in two ways:

- `container run`, `volume create` and `volume delete` fell back to the
project ID as stack ID when no stack was given. Without a default stack
this fails with an opaque API error.
- `stack delete` only emptied a project's default stack instead of
deleting it.

The root cause is a design flaw in the CLI, not in the API: the API
modelled stacks from the very beginning, so that the stack feature could
later be introduced properly without breaking the API. The CLI, however,
wrongly relied on every project always having a default stack (with the
project ID as its stack ID). This change removes that assumption.

Additionally, all stack-aware commands silently picked a project's stack
if it was the only one. Implicitly choosing a stack (e.g. for `volume
delete`) is risky, and scripts relying on it break as soon as a second
stack is created.

## Changes

- Remove `optionalStackFlags` / `withStackIdOrDefault`; `container run`,
`volume create` and `volume delete` now use the regular `stackFlags` /
`withStackId`
- Remove the auto-selection of a project's only stack from `withStackId`
- `stack delete` always calls `deleteStack`; `--with-volumes` is
deprecated and has no effect
- `volume create` checks that the stack belongs to the given project
(the project ID was only used for the default-stack fallback before)

## Breaking changes

- `container run`, `volume create`, `volume delete`, `stack deploy`,
`stack ps`, `stack delete` and `stack template install` fail with `No
stack ID given. Please specify one with --stack-id or set a default
stack with 'mw context set --stack-id <stack-id>'` if no stack ID is
given via flag, argument or context — even if the project has only a
single stack.
- `stack delete` removes a project's default stack instead of emptying
it.

## Testing

`yarn lint`, `yarn compile` and `yarn test` pass. There are no existing
tests covering stack resolution or the affected commands; the change was
not tested against the live API. The docs in `docs/*.md` will be
regenerated by the README workflow.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

# [1.25.0](https://github.com/mittwald/cli/compare/v1.24.1...v1.25.0) (2026-09-08)


### Features

* **cronjob:** support container cron jobs in create and update ([#2111](https://github.com/mittwald/cli/issues/2111)) ([0162c64](https://github.com/mittwald/cli/commit/0162c6433fde2ddf01110ac8695376e77783437e)), closes [#1981](https://github.com/mittwald/cli/issues/1981) [#1982](https://github.com/mittwald/cli/issues/1982)

## [1.24.1](https://github.com/mittwald/cli/compare/v1.24.0...v1.24.1) (2026-09-03)


### Bug Fixes

* **release:** switch to qwen3.8 for relase announcement ([#2100](https://github.com/mittwald/cli/issues/2100)) ([62c6f95](https://github.com/mittwald/cli/commit/62c6f955dee6cfdbbc0239f5a464a7a29d0dee55))
* unbreak yarn test:unit (jest 30.5.1 + cross-platform native bindings) ([#2102](https://github.com/mittwald/cli/issues/2102)) ([54fc821](https://github.com/mittwald/cli/commit/54fc8219b086c372a940af3feb9915d2975e5b04)), closes [#2094](https://github.com/mittwald/cli/issues/2094)

# [1.24.0](https://github.com/mittwald/cli/compare/v1.23.0...v1.24.0) (2026-09-01)


### Features

* **context:** enrich context getter to provide project details ([#2033](https://github.com/mittwald/cli/issues/2033)) ([8ba3323](https://github.com/mittwald/cli/commit/8ba332379cf3f6cd94ad2f8caa24ace0171d2fca)), closes [#929](https://github.com/mittwald/cli/issues/929)

# [1.23.0](https://github.com/mittwald/cli/compare/v1.22.0...v1.23.0) (2026-08-11)


### Features

* **container:** support env var expansion in consuming commands ([#2023](https://github.com/mittwald/cli/issues/2023)) ([b42b3b0](https://github.com/mittwald/cli/commit/b42b3b041c2f6bf819cf794b41607014a792e98e)), closes [#1572](https://github.com/mittwald/cli/issues/1572)

# [1.22.0](https://github.com/mittwald/cli/compare/v1.21.1...v1.22.0) (2026-08-06)


### Features

* **stack:** add support for container templates ([#2049](https://github.com/mittwald/cli/issues/2049)) ([57d9a3f](https://github.com/mittwald/cli/commit/57d9a3f87c18271d717a7626f76d249a72298553))

## [1.21.1](https://github.com/mittwald/cli/compare/v1.21.0...v1.21.1) (2026-07-24)


### Bug Fixes

* **app:** surface uninstall failures instead of reporting false success ([#1973](https://github.com/mittwald/cli/issues/1973)) ([9a7aaad](https://github.com/mittwald/cli/commit/9a7aaad59f3c2b9f8138281b298a130943a86eba)), closes [#1970](https://github.com/mittwald/cli/issues/1970)

# [1.21.0](https://github.com/mittwald/cli/compare/v1.20.3...v1.21.0) (2026-07-21)


### Bug Fixes

* **database:** adapt MySQL user update to @mittwald/api-client 4.420 ([#2020](https://github.com/mittwald/cli/issues/2020)) ([d1980b9](https://github.com/mittwald/cli/commit/d1980b97dec4d9ea9100d5cc1884033abb03ad04)), closes [#2017](https://github.com/mittwald/cli/issues/2017)


### Features

* **app:** add commands to link, unlink and replace an app's database ([#1971](https://github.com/mittwald/cli/issues/1971)) ([20bbbcd](https://github.com/mittwald/cli/commit/20bbbcd4650123ac528666dd5f16f4db4c7ac7cc)), closes [#1969](https://github.com/mittwald/cli/issues/1969)
* **database:** add "database mysql upgrade" command ([#2005](https://github.com/mittwald/cli/issues/2005)) ([1265923](https://github.com/mittwald/cli/commit/1265923076703c43aad4060624081cee1ed0ee08))
* **deploy:** build and push early exit for experimental deploy ([#2021](https://github.com/mittwald/cli/issues/2021)) ([225c8e0](https://github.com/mittwald/cli/commit/225c8e053f6345cfe320248fac141105ea03a9e0)), closes [#1990](https://github.com/mittwald/cli/issues/1990)

## [1.20.3](https://github.com/mittwald/cli/compare/v1.20.2...v1.20.3) (2026-07-16)


### Bug Fixes

* **database:** report the actual database status in list commands ([#2006](https://github.com/mittwald/cli/issues/2006)) ([2b17ba6](https://github.com/mittwald/cli/commit/2b17ba67690880cb50f823e9e49a777328cb43ec)), closes [#2005](https://github.com/mittwald/cli/issues/2005)

## [1.20.2](https://github.com/mittwald/cli/compare/v1.20.1...v1.20.2) (2026-07-07)


### Bug Fixes

* **project:** handle thrown 403 for inaccessible customer in project get ([#1988](https://github.com/mittwald/cli/issues/1988)) ([99f21a7](https://github.com/mittwald/cli/commit/99f21a733e27a1ab9d6f216fb8a43e430abf178e)), closes [#1956](https://github.com/mittwald/cli/issues/1956) [#1955](https://github.com/mittwald/cli/issues/1955)

## [1.20.1](https://github.com/mittwald/cli/compare/v1.20.0...v1.20.1) (2026-07-03)


### Bug Fixes

* **cronjob:** include container (service) cronjobs in list ([#1981](https://github.com/mittwald/cli/issues/1981)) ([5c03091](https://github.com/mittwald/cli/commit/5c03091fd2083416716180b48c86580bb36c3153)), closes [#1980](https://github.com/mittwald/cli/issues/1980)
* **cronjob:** render container cron jobs in "cronjob get" ([#1982](https://github.com/mittwald/cli/issues/1982)) ([97f5475](https://github.com/mittwald/cli/commit/97f5475982179aee8ffa3f478219ae95731dd289)), closes [#1981](https://github.com/mittwald/cli/issues/1981)
* **release:** do not specify model explicitly when announcing release ([b21740f](https://github.com/mittwald/cli/commit/b21740f1cd95e99671ae30630ec6accb140790f8))

# [1.20.0](https://github.com/mittwald/cli/compare/v1.19.0...v1.20.0) (2026-07-02)


### Features

* **domain:** add command to update a virtual host's paths ([#1953](https://github.com/mittwald/cli/issues/1953)) ([996c5be](https://github.com/mittwald/cli/commit/996c5be0d66eee700d228351b1a54530167b6fe9))

# [1.19.0](https://github.com/mittwald/cli/compare/v1.18.0...v1.19.0) (2026-07-01)


### Bug Fixes

* **project:** handle inaccessible customer in project get ([#1956](https://github.com/mittwald/cli/issues/1956)) ([203a95b](https://github.com/mittwald/cli/commit/203a95b9765d3d1ac8d85dc13ac2c38ab703c014))


### Features

* **app:** allow pinning system-software versions on app create ([#1954](https://github.com/mittwald/cli/issues/1954)) ([5bd527b](https://github.com/mittwald/cli/commit/5bd527b95d8f2ff0310256f61753d8bb8b9e2e1e))
* **experimental/deploy:** make image and service name configurable ([#1962](https://github.com/mittwald/cli/issues/1962)) ([47ba831](https://github.com/mittwald/cli/commit/47ba8310baaac8743c03fc5fb6179574a10256a4)), closes [#1960](https://github.com/mittwald/cli/issues/1960)

# [1.18.0](https://github.com/mittwald/cli/compare/v1.17.2...v1.18.0) (2026-06-25)


### Bug Fixes

* **release:** formatting in release.config.cjs ([7aad175](https://github.com/mittwald/cli/commit/7aad175e95f244c35213a4c84a6874f38b16ca88))


### Features

* **stack:** add stack set-update-schedule and stack unset-update-schedule commands ([#1938](https://github.com/mittwald/cli/issues/1938)) ([d58f217](https://github.com/mittwald/cli/commit/d58f21748731bec1ace57048437beccbc4801f44))
* **stack:** show update schedule in stack list ([#1939](https://github.com/mittwald/cli/issues/1939)) ([a5d990d](https://github.com/mittwald/cli/commit/a5d990dc91f2666006c7009827ee227026db4f07))

## [1.17.2](https://github.com/mittwald/cli/compare/v1.17.1...v1.17.2) (2026-06-03)


### Bug Fixes

* **domain/virtualhost:** keep colons in --path-to-url values ([#1880](https://github.com/mittwald/cli/issues/1880)) ([2e30d12](https://github.com/mittwald/cli/commit/2e30d1272413847850dbec9eb5d6670834c968db))

## [1.17.1](https://github.com/mittwald/cli/compare/v1.17.0...v1.17.1) (2026-06-01)


### Bug Fixes

* resolve hanging tight loop on windows ([#1873](https://github.com/mittwald/cli/issues/1873)) ([b863a5b](https://github.com/mittwald/cli/commit/b863a5ba2b6eb2d35fdd42befb6558bad7910de0))
* work around broken log API endpoint by ignoring RST_STREAM data frames ([#1877](https://github.com/mittwald/cli/issues/1877)) ([8844603](https://github.com/mittwald/cli/commit/884460359d485a49990eb6c6c68439427d9178b1)), closes [#1677](https://github.com/mittwald/cli/issues/1677) [#1677](https://github.com/mittwald/cli/issues/1677)

# [1.17.0](https://github.com/mittwald/cli/compare/v1.16.2...v1.17.0) (2026-05-20)


### Features

* **deploy:** add experimental zero-config deploy command ([#1705](https://github.com/mittwald/cli/issues/1705)) ([25a0da9](https://github.com/mittwald/cli/commit/25a0da9eff64409e961154111342972f7dc57392))

## [1.16.2](https://github.com/mittwald/cli/compare/v1.16.1...v1.16.2) (2026-05-20)


### Bug Fixes

* **ci:** use relative paths for artifact download target ([#1848](https://github.com/mittwald/cli/issues/1848)) ([3457963](https://github.com/mittwald/cli/commit/3457963038d2c5f335b3a1b17dd1423fe2d362fa))

## [1.16.1](https://github.com/mittwald/cli/compare/v1.16.0...v1.16.1) (2026-05-19)


### Bug Fixes

* **ci:** fix build pipeline for Homebrew and Docker releases ([#1846](https://github.com/mittwald/cli/issues/1846)) ([10e1718](https://github.com/mittwald/cli/commit/10e171872a47ea924d1ae01d4d795c38dd2e4e9a))

# [1.16.0](https://github.com/mittwald/cli/compare/v1.15.0...v1.16.0) (2026-05-11)


### Features

* **stack:** add `-ojson` and `--quiet` machine-readable output to `stack deploy` ([#1796](https://github.com/mittwald/cli/issues/1796)) ([431f1ea](https://github.com/mittwald/cli/commit/431f1ea78fb575b5b8b1f890140c8af6d2abab2c)), closes [#1788](https://github.com/mittwald/cli/issues/1788)

# [1.15.0](https://github.com/mittwald/cli/compare/v1.14.0...v1.15.0) (2026-04-13)


### Features

* **stack:** warn about container deletion during stack deploy ([#1755](https://github.com/mittwald/cli/issues/1755)) ([8e3e6e6](https://github.com/mittwald/cli/commit/8e3e6e6a9e8ed632becaac17697b253784fad1fc)), closes [#1400](https://github.com/mittwald/cli/issues/1400)

# [1.14.0](https://github.com/mittwald/cli/compare/v1.13.4...v1.14.0) (2026-03-30)


### Features

* Add DotfileContextProvider (.mw-context.json) ([#1734](https://github.com/mittwald/cli/issues/1734)) ([4129200](https://github.com/mittwald/cli/commit/41292007e6cecc9874e01a15b6b95dd218eac333))

## [1.13.4](https://github.com/mittwald/cli/compare/v1.13.3...v1.13.4) (2026-03-12)


### Bug Fixes

* **ddev:** handle PHP extended support versions in `mw ddev init` ([#1696](https://github.com/mittwald/cli/issues/1696)) ([0325053](https://github.com/mittwald/cli/commit/032505322bd0c06707e4fd1570bcca88236cc43c)), closes [mittwald/cli#1695](https://github.com/mittwald/cli/issues/1695)
* **ssh:** embed known host keys for mittwald clusters ([#1667](https://github.com/mittwald/cli/issues/1667)) ([1ab2917](https://github.com/mittwald/cli/commit/1ab2917eaa98d095c39338c8cd2154d68fab0443)), closes [#1260](https://github.com/mittwald/cli/issues/1260)

## [1.13.3](https://github.com/mittwald/cli/compare/v1.13.2...v1.13.3) (2026-02-17)


### Bug Fixes

* **stack:** clarify wording in container update docstring ([#1662](https://github.com/mittwald/cli/issues/1662)) ([d31a3f0](https://github.com/mittwald/cli/commit/d31a3f0ded2e54d8b2e0d762880d8dd1f7974c30))
