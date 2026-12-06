import { normalizeGithubBranch, parseGithubRepoSlug } from '../utils/seoArticles.ts';

export interface GithubSyncResult {
  pushed: boolean;
  skippedReason?: string;
  commitSha?: string;
  branch?: string;
}

const TARGET_FILE_PATH = 'data/auto-articles.json';

async function fetchExistingFileSha(
  owner: string,
  repo: string,
  branch: string,
  token: string
): Promise<string | undefined> {
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/contents/${TARGET_FILE_PATH}?ref=${encodeURIComponent(branch)}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'GlobalVisa-AutoPublisher/1.0',
    },
  });

  if (res.status === 404) {
    return undefined;
  }
  if (!res.ok) {
    throw new Error(`GitHub GET contents failed (${res.status})`);
  }
  const data = (await res.json()) as { sha?: unknown };
  return typeof data.sha === 'string' ? data.sha : undefined;
}

async function putFileToGithub(
  owner: string,
  repo: string,
  branch: string,
  token: string,
  contentUtf8: string,
  commitMessage: string,
  sha?: string
): Promise<{ ok: boolean; status: number; commitSha?: string; errorText?: string }> {
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/contents/${TARGET_FILE_PATH}`;

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'GlobalVisa-AutoPublisher/1.0',
    },
    body: JSON.stringify({
      message: commitMessage,
      content: Buffer.from(contentUtf8, 'utf8').toString('base64'),
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (res.ok) {
    const json = (await res.json()) as { commit?: { sha?: string } };
    return {
      ok: true,
      status: res.status,
      commitSha: json.commit?.sha,
    };
  }

  return {
    ok: false,
    status: res.status,
    errorText: await res.text().catch(() => ''),
  };
}

export async function syncAutoArticlesToGitHub(
  jsonContent: string,
  articleSlug: string
): Promise<GithubSyncResult> {
  const token = (process.env.GITHUB_TOKEN || '').trim();
  const repoRaw = (process.env.GITHUB_REPO || '').trim();
  const branch = normalizeGithubBranch(process.env.GITHUB_BRANCH);

  if (!token || !repoRaw) {
    return {
      pushed: false,
      skippedReason:
        'Chưa cấu hình GITHUB_TOKEN và GITHUB_REPO trong Settings > Secrets nên chỉ lưu cục bộ.',
    };
  }

  const parsedRepo = parseGithubRepoSlug(repoRaw);
  if (!parsedRepo) {
    return {
      pushed: false,
      skippedReason: 'GITHUB_REPO không đúng định dạng owner/repo.',
    };
  }

  const { owner, repo } = parsedRepo;
  const safeSlug = articleSlug.replace(/[^a-z0-9-]/gi, '-').slice(0, 80);
  const commitMessage = `chore(seo): publish ${safeSlug}`;

  try {
    const initialSha = await fetchExistingFileSha(owner, repo, branch, token);
    let attempt = await putFileToGithub(
      owner,
      repo,
      branch,
      token,
      jsonContent,
      commitMessage,
      initialSha
    );

    // Retry once on 409 conflict with fresh SHA
    if (!attempt.ok && attempt.status === 409) {
      const freshSha = await fetchExistingFileSha(owner, repo, branch, token);
      attempt = await putFileToGithub(
        owner,
        repo,
        branch,
        token,
        jsonContent,
        commitMessage,
        freshSha
      );
    }

    if (!attempt.ok) {
      return {
        pushed: false,
        skippedReason: `GitHub từ chối cập nhật (${attempt.status}). Kiểm tra quyền Contents: Write của GITHUB_TOKEN.`,
      };
    }

    return {
      pushed: true,
      commitSha: attempt.commitSha,
      branch,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'GitHub sync error';
    return {
      pushed: false,
      skippedReason: `Không thể đồng bộ lên GitHub (${msg}).`,
    };
  }
}
