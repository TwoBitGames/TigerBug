import {Link} from 'react-router-dom';
import {ProjectLogo} from './ui/project-logo';
import {FadeIn} from './motion';
import type {Project} from '../types';

export const ProjectList = ({projects}: {projects: Project[]}) => (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((project, index) => (
            <FadeIn key={project.id} index={index} className="flex">
                <Link
                    to={`/projects/${project.id}`}
                    className="group flex w-full flex-col gap-3 rounded-xl border border-border bg-card p-5 outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0"
                >
                    <div className="flex items-center gap-3">
                        <ProjectLogo project={project} size="md"/>
                        <h2 className="min-w-0 text-lg font-semibold leading-tight break-words">{project.name}</h2>
                    </div>
                    {project.description && (
                        <p className="line-clamp-3 text-sm text-muted-foreground">{project.description}</p>
                    )}
                </Link>
            </FadeIn>
        ))}
    </div>
);
