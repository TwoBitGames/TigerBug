import {Link, useNavigate} from 'react-router-dom';
import {FileQuestion} from 'lucide-react';
import {Button} from '../components/ui/button';
import {EmptyState} from '../components/ui/states';

export const NotFoundPage = () => {
    const navigate = useNavigate();

    return (
        <main className="container py-12">
            <EmptyState
                icon={<FileQuestion/>}
                title="Page not found"
                description="This address does not exist, or the page was moved."
                action={(
                    <>
                        <Button variant="outline" onClick={() => navigate(-1)}>Go back</Button>
                        <Button asChild><Link to="/">All projects</Link></Button>
                    </>
                )}
            />
        </main>
    );
};
