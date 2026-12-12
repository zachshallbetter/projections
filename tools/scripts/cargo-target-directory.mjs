import {spawnSync} from 'node:child_process'

/** The output directory Cargo resolved for a build with no explicit `--target-dir`. */
export function cargoTargetDirectory(root) {
  const metadata = spawnSync('cargo', ['metadata', '--locked', '--format-version', '1', '--no-deps'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  if (metadata.error) throw metadata.error
  if (metadata.status !== 0) throw new Error('Cargo could not resolve the build target directory')
  return JSON.parse(metadata.stdout).target_directory
}
