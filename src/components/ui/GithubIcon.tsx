import { SocialIcon } from "@/lib/icons";

export function GithubIcon({ size = 18, className }: { size?: number; className?: string }) {
  return <SocialIcon name="github" size={size} className={className} />;
}
