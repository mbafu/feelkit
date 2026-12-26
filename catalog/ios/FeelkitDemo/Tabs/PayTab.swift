import SwiftUI

struct PayTab: View {
    private let paid = [
        Place(photo: "black-sand", name: "Ferry", detail: "You paid, split with Theo", value: "$38"),
        Place(photo: "campfire", name: "Firewood", detail: "Theo paid", value: "$12"),
        Place(photo: "night-road", name: "Petrol", detail: "You paid, split with Theo", value: "$64"),
        Place(photo: "coffee", name: "Coffee", detail: "Theo paid", value: "$11"),
    ]

    var body: some View {
        TabPage(title: "Pay", action: "add") {
            VStack(alignment: .leading, spacing: 20) {
                HStack(spacing: 12) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text("You owe Mara").text(.bodyStrong)
                        Text("Tide House, 3 nights, split two ways").text(.small, Colour.inkSoft)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    Avatar(name: "Mara")
                }
                Text("$465").text(.number)
                Text("Pay Mara")
                    .text(.bodyStrong, Colour.photoInk)
                    .padding(.horizontal, 24)
                    .frame(maxWidth: .infinity, minHeight: 52)
                    .greenGlass()
            }
            .padding(20)
            .background(Colour.surface, in: .rect(cornerRadius: Radius.card, style: .continuous))
            .padding(.horizontal, 20)
            .padding(.top, 4)
            Heading(title: "Paid this trip").padding(.top, 24).padding(.bottom, 12)
            PlaceRows(places: paid)
        }
    }
}
