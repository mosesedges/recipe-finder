const variants = {
  blue: "bg-blue-100 text-blue-800",
  green: "bg-green-100 text-green-800",
  gray: "bg-gray-100 text-gray-700",
};

interface TagProps {
  variant: keyof typeof variants;
  children: React.ReactNode;
}

/** Small label chip: blue for categories, green for areas, gray for recipe tags. */
export default function Tag({ variant, children }: TagProps) {
  return (
    <span className={`${variants[variant]} px-2 py-1 rounded`}>{children}</span>
  );
}
