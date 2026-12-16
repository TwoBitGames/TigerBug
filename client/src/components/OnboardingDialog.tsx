import {useState} from 'react';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {Label} from './ui/label';
import {Notice} from './ui/notice';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from './ui/dialog';
import {useAuth} from '../contexts/AuthContext';
import {Loader2} from 'lucide-react';

interface OnboardingDialogProps {
    isOpen: boolean;
    onClose: () => void;
}

export const OnboardingDialog = ({isOpen, onClose}: OnboardingDialogProps) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const {setupFirstAdmin} = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            await setupFirstAdmin(email, password);
            onClose();
        } catch (err: any) {
            setError(err.message || 'An error occurred during setup');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={() => {
        }}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Welcome to TigerBug</DialogTitle>
                    <DialogDescription>
                        Create the admin account to get started. It can manage projects, users and all settings.
                    </DialogDescription>
                </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="setup-email" className="text-foreground font-medium">Admin Email</Label>
                            <Input
                                id="setup-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="admin@example.com"
                                required
                                className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="setup-password" className="text-foreground font-medium">Password</Label>
                            <Input
                                id="setup-password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter a secure password (min. 6 characters)"
                                required
                                className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                            />
                        </div>

                        {error && (
                            <Notice tone="error">{error}</Notice>
                        )}

                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="w-full"
                        >
                            {isLoading && <Loader2 className="animate-spin"/>}
                            Create admin account
                        </Button>
                    </form>
            </DialogContent>
        </Dialog>
    );
};
